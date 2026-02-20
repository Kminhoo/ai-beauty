import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Req } from "@nestjs/common";
import { SkinProfileService } from "./skin-profile.service";
import type { UpsertSkinProfileBody } from "./skin-profile.types";
import { assertInternalApiRequest } from "../common/internal-request";

@Controller("skin-profile")
export class SkinProfileController {
  constructor(private readonly skinProfileService: SkinProfileService) {}

  @Get(":userId")
  async getByUserId(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Param("userId") userId: string,
  ) {
    assertInternalApiRequest(request);
    const profile = await this.skinProfileService.getByUserId(userId);
    if (!profile) {
      throw new NotFoundException("저장된 피부 분석 데이터가 없습니다.");
    }
    return profile;
  }

  @Post("upsert")
  async upsert(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: UpsertSkinProfileBody,
  ) {
    assertInternalApiRequest(request);
    if (!body?.userId) {
      throw new BadRequestException("userId는 필수입니다.");
    }
    if (typeof body.payload === "undefined") {
      throw new BadRequestException("payload는 필수입니다.");
    }

    return this.skinProfileService.upsert(body.userId, body.payload);
  }
}
