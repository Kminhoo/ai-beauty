import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { assertInternalApiRequest } from "../common/internal-request";
import { AnalysisHistoryService } from "./analysis-history.service";
import type { CreateAnalysisHistoryBody } from "./analysis-history.types";

@Controller("analysis-history")
export class AnalysisHistoryController {
  constructor(private readonly analysisHistoryService: AnalysisHistoryService) {}

  @Post()
  async create(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Body() body: CreateAnalysisHistoryBody,
  ) {
    assertInternalApiRequest(request);
    if (!body?.userId) {
      throw new BadRequestException("userId는 필수입니다.");
    }
    if (!body?.feature) {
      throw new BadRequestException("feature는 필수입니다.");
    }
    if (!body?.title) {
      throw new BadRequestException("title은 필수입니다.");
    }

    return this.analysisHistoryService.create(body);
  }

  @Get(":userId/recent")
  async getRecent(
    @Req() request: { headers?: Record<string, string | string[] | undefined> },
    @Param("userId") userId: string,
    @Query("limit") limit?: string,
  ) {
    assertInternalApiRequest(request);
    return this.analysisHistoryService.getRecentByUserId(userId, Number(limit ?? 5));
  }
}

