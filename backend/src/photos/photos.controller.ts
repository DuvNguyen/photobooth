import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PhotosService } from './photos.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdatePhotoDto, ReorderPhotosDto, SwapPositionsDto } from './dto/photo.dto';
import { MediaType } from '../entities/photo.entity';

@Controller('photos')
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Get()
  async findAll() {
    return this.photosService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Photo with ID ${id} not found`);
    }
    return this.photosService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadPhoto(
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('mediaType') mediaType?: MediaType,
  ) {
    return this.photosService.uploadPhoto(file, title, mediaType);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('reorder')
  async reorder(@Body() reorderDto: ReorderPhotosDto) {
    return this.photosService.reorder(reorderDto.items);
  }

  @UseGuards(JwtAuthGuard)
  @Post('swap')
  async swapPositions(@Body() swapDto: SwapPositionsDto) {
    return this.photosService.swapPositions(swapDto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updatePhotoDto: UpdatePhotoDto) {
    return this.photosService.update(id, updatePhotoDto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.photosService.delete(id);
  }
}
