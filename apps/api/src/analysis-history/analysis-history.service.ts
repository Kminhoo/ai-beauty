import { BadRequestException, Injectable } from "@nestjs/common";
import { AnalysisFeature, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { AnalysisFeatureInput, CreateAnalysisHistoryBody } from "./analysis-history.types";

@Injectable()
export class AnalysisHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateAnalysisHistoryBody) {
    const userId = input.userId?.trim();
    const title = input.title?.trim();
    const feature = this.toFeatureEnum(input.feature);
    const summary = input.summary?.trim() || null;

    if (!userId) {
      throw new BadRequestException("userId는 필수입니다.");
    }
    if (!title) {
      throw new BadRequestException("title은 필수입니다.");
    }

    return this.prisma.analysisHistory.create({
      data: {
        userId,
        feature,
        title,
        summary,
        meta:
          typeof input.meta === "undefined"
            ? undefined
            : (input.meta as Prisma.InputJsonValue),
      },
    });
  }

  async getRecentByUserId(userId: string, limit = 5) {
    const id = userId?.trim();
    if (!id) {
      throw new BadRequestException("userId는 필수입니다.");
    }

    return this.prisma.analysisHistory.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: Math.max(1, Math.min(20, limit)),
    });
  }

  private toFeatureEnum(feature: AnalysisFeatureInput): AnalysisFeature {
    switch (feature) {
      case "SIMULATE":
        return AnalysisFeature.SIMULATE;
      case "RECOVERY_CHECK":
        return AnalysisFeature.RECOVERY_CHECK;
      case "SKIN_INGREDIENT":
        return AnalysisFeature.SKIN_INGREDIENT;
      case "PRODUCT_MATCH":
        return AnalysisFeature.PRODUCT_MATCH;
      default:
        throw new BadRequestException("지원하지 않는 feature 입니다.");
    }
  }
}
