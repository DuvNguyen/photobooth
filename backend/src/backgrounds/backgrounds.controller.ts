import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { BackgroundsService } from './backgrounds.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('backgrounds')
export class BackgroundsController {
  constructor(private readonly backgroundsService: BackgroundsService) {}

  @Get()
  async findAll() {
    return this.backgroundsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadBackground(
    @UploadedFile() file: Express.Multer.File,
    @Body('name') name?: string,
  ) {
    return this.backgroundsService.uploadBackground(file, name);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async deleteBackground(@Param('id') id: string) {
    return this.backgroundsService.deleteBackground(id);
  }
}
