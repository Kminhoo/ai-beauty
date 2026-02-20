import { Module } from "@nestjs/common";

import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SkinProfileModule } from "./skin-profile/skin-profile.module";

@Module({
  imports: [PrismaModule, AuthModule, SkinProfileModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
