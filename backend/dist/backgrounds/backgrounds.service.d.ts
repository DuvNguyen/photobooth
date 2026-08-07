import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Background } from '../entities/background.entity';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
export declare class BackgroundsService implements OnModuleInit {
    private backgroundRepository;
    private cloudinaryService;
    private readonly logger;
    constructor(backgroundRepository: Repository<Background>, cloudinaryService: CloudinaryService);
    onModuleInit(): Promise<void>;
    findAll(): Promise<Background[]>;
    uploadBackground(file: Express.Multer.File, name?: string): Promise<Background>;
    deleteBackground(id: string): Promise<{
        message: string;
    }>;
}
