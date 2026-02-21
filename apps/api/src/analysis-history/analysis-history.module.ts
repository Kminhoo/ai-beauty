import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { AnalysisHistoryController } from "./analysis-history.controller";
import { AnalysisHistoryService } from "./analysis-history.service";

@Module({
  imports: [PrismaModule],
  controllers: [AnalysisHistoryController],
  providers: [AnalysisHistoryService],
})
export class AnalysisHistoryModule {}

