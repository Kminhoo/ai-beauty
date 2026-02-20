import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SkinProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getByUserId(userId: string) {
    if (!userId?.trim()) {
      throw new BadRequestException("userId는 필수입니다.");
    }

    return this.prisma.skinProfile.findUnique({
      where: { userId },
    });
  }

  async upsert(userId: string, payload: unknown) {
    if (!userId?.trim()) {
      throw new BadRequestException("userId는 필수입니다.");
    }
    if (typeof payload === "undefined") {
      throw new BadRequestException("payload는 필수입니다.");
    }

    return this.prisma.skinProfile.upsert({
      where: { userId },
      update: { payload: payload as object },
      create: { userId, payload: payload as object },
    });
  }
}
