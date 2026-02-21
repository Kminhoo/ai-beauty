import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import type { LogoutBody, RefreshBody, SocialExchangeBody } from "./auth.types";
import { assertInternalApiRequest } from "../common/internal-request";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("social/exchange")
  async socialExchange(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: SocialExchangeBody,
  ) {
    assertInternalApiRequest(request);
    if (!body?.provider || !body?.providerUserId) {
      throw new BadRequestException("provider, providerUserId는 필수입니다.");
    }
    return this.authService.exchangeSocialLogin(body);
  }

  @Post("refresh")
  async refresh(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: RefreshBody,
  ) {
    assertInternalApiRequest(request);
    if (!body?.refreshToken) {
      throw new BadRequestException("refreshToken은 필수입니다.");
    }
    return this.authService.refresh(body.refreshToken);
  }

  @Post("logout")
  async logout(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: LogoutBody,
  ) {
    assertInternalApiRequest(request);
    return this.authService.logout(body?.refreshToken);
  }

  @Get("users/:userId/summary")
  async getUserSummary(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Param("userId") userId: string,
  ) {
    assertInternalApiRequest(request);
    return this.authService.getUserSummary(userId);
  }

  @Patch("users/:userId/name")
  async updateUserName(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Param("userId") userId: string,
    @Body() body: { name?: string },
  ) {
    assertInternalApiRequest(request);
    if (!body?.name) {
      throw new BadRequestException("name은 필수입니다.");
    }
    return this.authService.updateUserName(userId, body.name);
  }
}
