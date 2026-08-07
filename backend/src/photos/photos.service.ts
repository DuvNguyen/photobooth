import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Photo, MediaType } from '../entities/photo.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { UpdatePhotoDto, ReorderItemDto, SwapPositionsDto } from './dto/photo.dto';

@Injectable()
export class PhotosService {
  private readonly logger = new Logger(PhotosService.name);

  constructor(
    @InjectRepository(Photo)
    private photoRepository: Repository<Photo>,
    private cloudinaryService: CloudinaryService,
  ) {}

  private getFolderForMediaType(mediaType: MediaType): string {
    if (mediaType === MediaType.BIG_PHOTO || mediaType === MediaType.LANDSCAPE || mediaType === MediaType.VIDEO) {
      return 'photobooth-online/big-photo';
    }
    return 'photobooth-online/photo';
  }

  async findAll(): Promise<Photo[]> {
    return this.photoRepository.find({
      order: {
        position: 'ASC',
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: string): Promise<Photo> {
    const photo = await this.photoRepository.findOne({ where: { id } });
    if (!photo) {
      throw new NotFoundException(`Photo with ID ${id} not found`);
    }
    return photo;
  }

  async uploadPhoto(
    file: Express.Multer.File,
    title?: string,
    mediaType: MediaType = MediaType.PHOTO,
  ): Promise<Photo> {
    if (!file) {
      throw new BadRequestException('No file provided for upload');
    }

    // Determine mediaType if video
    if (file.mimetype.startsWith('video/')) {
      mediaType = MediaType.VIDEO;
    }

    const folder = this.getFolderForMediaType(mediaType);

    // Upload to Cloudinary with target folder
    const { url, publicId } = await this.cloudinaryService.uploadFile(file, folder);

    // Get max current position
    const maxPosResult = await this.photoRepository
      .createQueryBuilder('photo')
      .select('MAX(photo.position)', 'max')
      .getRawOne();

    const newPosition = (maxPosResult && maxPosResult.max !== null) ? Number(maxPosResult.max) + 1 : 0;

    const newPhoto = this.photoRepository.create({
      title: title || '',
      url,
      cloudinaryPublicId: publicId,
      mediaType,
      position: newPosition,
    });

    return this.photoRepository.save(newPhoto);
  }

  async reorder(items: ReorderItemDto[]): Promise<{ success: boolean }> {
    for (const item of items) {
      await this.photoRepository.update(item.id, { position: item.position });
    }
    return { success: true };
  }

  async swapPositions(swapDto: SwapPositionsDto): Promise<{ success: boolean; photos: Photo[] }> {
    const photo1 = await this.findOne(swapDto.id1);
    const photo2 = await this.findOne(swapDto.id2);

    const tempPos = photo1.position;
    photo1.position = photo2.position;
    photo2.position = tempPos;

    await this.photoRepository.save([photo1, photo2]);

    return {
      success: true,
      photos: [photo1, photo2],
    };
  }

  async update(id: string, updatePhotoDto: UpdatePhotoDto): Promise<Photo> {
    const photo = await this.findOne(id);
    Object.assign(photo, updatePhotoDto);
    return this.photoRepository.save(photo);
  }

  async delete(id: string): Promise<{ message: string }> {
    const photo = await this.findOne(id);

    const isVideo = photo.mediaType === MediaType.VIDEO;
    
    // Purge from Cloudinary
    try {
      await this.cloudinaryService.deleteFile(photo.cloudinaryPublicId, isVideo);
    } catch (err) {
      this.logger.warn(`Could not delete Cloudinary asset ${photo.cloudinaryPublicId}: ${err.message}`);
    }

    // Delete DB record
    await this.photoRepository.remove(photo);

    return { message: 'Photo deleted successfully' };
  }
}
