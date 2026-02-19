import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { SocialProvider, type User } from "@prisma/client";
import { createHash, randomUUID } from "node:crypto";
import { decode, sign, verify, type JwtPayload, type SignOptions } from "jsonwebtoken";
import { PrismaService } from "../prisma/prisma.service";
import type { SocialExchangeBody, SocialProviderInput } from "./auth.types";

type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresIn: string;
};

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async exchangeSocialLogin(input: SocialExchangeBody) {
    const provider = this.toProviderEnum(input.provider);
    const providerUserId = input.providerUserId.trim();
    const email = input.email?.trim().toLowerCase();
    const name = input.name?.trim() || null;
    const profileImage = input.profileImage?.trim() || null;

    let account = await this.prisma.socialAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: {
        user: true,
      },
    });

    if (!account) {
      let user: User | null = null;
      if (email) {
        user = await this.prisma.user.findUnique({ where: { email } });
      }

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email: email ?? null,
            name,
            profileImage,
          },
        });
      }

      account = await this.prisma.socialAccount.create({
        data: {
          provider,
          providerUserId,
          email: email ?? null,
          name,
          profileImage,
          userId: user.id,
        },
        include: {
          user: true,
        },
      });
    } else {
      await this.prisma.socialAccount.update({
        where: { id: account.id },
        data: {
          email: email ?? account.email,
          name: name ?? account.name,
          profileImage: profileImage ?? account.profileImage,
        },
      });

      await this.prisma.user.update({
        where: { id: account.userId },
        data: {
          email: email ?? account.user.email,
          name: name ?? account.user.name,
          profileImage: profileImage ?? account.user.profileImage,
        },
      });
    }

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: account.userId },
    });

    const tokens = await this.issueTokenPair(user.id, user.email ?? undefined);
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        profileImage: user.profileImage,
      },
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const refreshSecret = this.getEnv("JWT_REFRESH_SECRET");
    const payload = this.verifyJwt(refreshToken, refreshSecret);
    if (payload.type !== "refresh") {
      throw new UnauthorizedException("유효하지 않은 refresh token 타입입니다.");
    }

    const tokenHash = this.hashToken(refreshToken);
    const saved = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
      },
    });

    if (!saved) {
      throw new UnauthorizedException("refresh token이 이미 무효화되었거나 존재하지 않습니다.");
    }

    if (saved.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException("refresh token이 만료되었습니다.");
    }

    await this.prisma.refreshToken.update({
      where: { id: saved.id },
      data: { revokedAt: new Date() },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException("사용자를 찾을 수 없습니다.");
    }

    return this.issueTokenPair(user.id, user.email ?? undefined);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) {
      return { ok: true };
    }

    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return { ok: true };
  }

  private toProviderEnum(provider: SocialProviderInput): SocialProvider {
    switch (provider) {
      case "google":
        return SocialProvider.GOOGLE;
      case "naver":
        return SocialProvider.NAVER;
      case "kakao":
        return SocialProvider.KAKAO;
      default:
        throw new BadRequestException("지원하지 않는 소셜 provider 입니다.");
    }
  }

  private verifyJwt(token: string, secret: string) {
    try {
      return verify(token, secret) as JwtPayload & { sub: string; type?: string };
    } catch {
      throw new UnauthorizedException("유효하지 않은 토큰입니다.");
    }
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private parseExpiresAt(token: string): Date {
    const payload = decode(token) as JwtPayload | null;
    if (!payload?.exp) {
      throw new BadRequestException("토큰 만료시간(exp)을 확인할 수 없습니다.");
    }
    return new Date(payload.exp * 1000);
  }

  private async issueTokenPair(userId: string, email?: string): Promise<TokenPair> {
    const accessSecret = this.getEnv("JWT_ACCESS_SECRET");
    const refreshSecret = this.getEnv("JWT_REFRESH_SECRET");
    const accessTokenExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN ?? "15m";
    const refreshTokenExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN ?? "14d";

    const accessToken = sign(
      {
        email: email ?? null,
      },
      accessSecret,
      {
        subject: userId,
        expiresIn: accessTokenExpiresIn as SignOptions["expiresIn"],
      },
    );

    const refreshToken = sign(
      {
        type: "refresh",
        jti: randomUUID(),
      },
      refreshSecret,
      {
        subject: userId,
        expiresIn: refreshTokenExpiresIn as SignOptions["expiresIn"],
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: this.parseExpiresAt(refreshToken),
      },
    });

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn,
      refreshTokenExpiresIn,
    };
  }

  private getEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new BadRequestException(`${key} 환경변수가 설정되지 않았습니다.`);
    }
    return value;
  }
}
