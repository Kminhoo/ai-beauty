import { BadRequestException, Body, Controller, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";
import type { LogoutBody, RefreshBody, SocialExchangeBody } from "./auth.types";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("social/exchange")
  async socialExchange(@Body() body: SocialExchangeBody) {
    if (!body?.provider || !body?.providerUserId) {
      throw new BadRequestException("provider, providerUserId는 필수입니다.");
    }
    return this.authService.exchangeSocialLogin(body);
  }

  @Post("refresh")
  async refresh(@Body() body: RefreshBody) {
    if (!body?.refreshToken) {
      throw new BadRequestException("refreshToken은 필수입니다.");
    }
    return this.authService.refresh(body.refreshToken);
  }

  @Post("logout")
  async logout(@Body() body: LogoutBody) {
    return this.authService.logout(body?.refreshToken);
  }
}

