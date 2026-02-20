import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { SkinProfileController } from "./skin-profile.controller";
import { SkinProfileService } from "./skin-profile.service";

@Module({
  imports: [PrismaModule],
  controllers: [SkinProfileController],
  providers: [SkinProfileService],
})
export class SkinProfileModule {}
