import { Module } from "@nestjs/common";

import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AnalysisHistoryModule } from "./analysis-history/analysis-history.module";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SkinProfileModule } from "./skin-profile/skin-profile.module";

@Module({
  imports: [PrismaModule, AuthModule, SkinProfileModule, AnalysisHistoryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
