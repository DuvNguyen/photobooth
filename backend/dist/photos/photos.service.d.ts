import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Photo, MediaType } from '../entities/photo.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { UpdatePhotoDto, ReorderItemDto, SwapPositionsDto } from './dto/photo.dto';
export declare class PhotosService implements OnModuleInit {
    private photoRepository;
    private cloudinaryService;
    private readonly logger;
    constructor(photoRepository: Repository<Photo>, cloudinaryService: CloudinaryService);
    onModuleInit(): Promise<void>;
    normalizeCategoryPositions(): Promise<void>;
    private getFolderForMediaType;
    findAll(): Promise<Photo[]>;
    findOne(id: string): Promise<Photo>;
    uploadPhoto(file: Express.Multer.File, title?: string, mediaType?: MediaType): Promise<Photo>;
    reorder(items: ReorderItemDto[]): Promise<{
        success: boolean;
    }>;
    swapPositions(swapDto: SwapPositionsDto): Promise<{
        success: boolean;
        photos: Photo[];
    }>;
    update(id: string, updatePhotoDto: UpdatePhotoDto): Promise<Photo>;
    delete(id: string): Promise<{
        message: string;
    }>;
}
