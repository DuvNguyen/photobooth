import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Background } from '../entities/background.entity';
import { BackgroundsService } from './backgrounds.service';
import { BackgroundsController } from './backgrounds.controller';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [TypeOrmModule.forFeature([Background]), CloudinaryModule],
  providers: [BackgroundsService],
  controllers: [BackgroundsController],
  exports: [BackgroundsService],
})
export class BackgroundsModule {}
