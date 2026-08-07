import { Injectable, NotFoundException, BadRequestException, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Background } from '../entities/background.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Injectable()
export class BackgroundsService implements OnModuleInit {
  private readonly logger = new Logger(BackgroundsService.name);

  constructor(
    @InjectRepository(Background)
    private backgroundRepository: Repository<Background>,
    private cloudinaryService: CloudinaryService,
  ) {}

  async onModuleInit() {
    const count = await this.backgroundRepository.count();
    if (count === 0) {
      const defaults = [
        { name: 'Wallpaper 1', url: '/png/fullSreenBackGround2.jpg', position: 1 },
        { name: 'Wallpaper 2', url: '/png/fullSreenBackGround1.jpg', position: 2 },
        { name: 'Pink Grid', url: '/png/PinkGridBackGround.jpg', position: 3 },
      ];

      for (const item of defaults) {
        const bg = this.backgroundRepository.create(item);
        await this.backgroundRepository.save(bg);
      }
      this.logger.log('Seeded default background options');
    }
  }

  async findAll(): Promise<Background[]> {
    return this.backgroundRepository.find({
      order: {
        position: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  async uploadBackground(file: Express.Multer.File, name?: string): Promise<Background> {
    if (!file) {
      throw new BadRequestException('No background image file provided');
    }

    const { url, publicId } = await this.cloudinaryService.uploadFile(file, 'photobooth-online/backgrounds');

    const maxPosResult = await this.backgroundRepository
      .createQueryBuilder('bg')
      .select('MAX(bg.position)', 'max')
      .getRawOne();

    const newPosition = (maxPosResult && maxPosResult.max !== null) ? Number(maxPosResult.max) + 1 : 1;

    const newBg = this.backgroundRepository.create({
      name: name || `Background #${newPosition}`,
      url,
      cloudinaryPublicId: publicId,
      position: newPosition,
    });

    return this.backgroundRepository.save(newBg);
  }

  async deleteBackground(id: string): Promise<{ message: string }> {
    const bg = await this.backgroundRepository.findOne({ where: { id } });
    if (!bg) {
      throw new NotFoundException(`Background with ID ${id} not found`);
    }

    if (bg.cloudinaryPublicId) {
      try {
        await this.cloudinaryService.deleteFile(bg.cloudinaryPublicId);
      } catch (err) {
        this.logger.warn(`Could not delete Cloudinary asset ${bg.cloudinaryPublicId}: ${err.message}`);
      }
    }

    await this.backgroundRepository.remove(bg);
    return { message: 'Background option deleted successfully' };
  }
}
