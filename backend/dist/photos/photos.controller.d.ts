import { PhotosService } from './photos.service';
import { UpdatePhotoDto, ReorderPhotosDto, SwapPositionsDto } from './dto/photo.dto';
import { MediaType } from '../entities/photo.entity';
export declare class PhotosController {
    private readonly photosService;
    constructor(photosService: PhotosService);
    findAll(): Promise<import("../entities/photo.entity").Photo[]>;
    findOne(id: string): Promise<import("../entities/photo.entity").Photo>;
    uploadPhoto(file: Express.Multer.File, title?: string, mediaType?: MediaType): Promise<import("../entities/photo.entity").Photo>;
    reorder(reorderDto: ReorderPhotosDto): Promise<{
        success: boolean;
    }>;
    swapPositions(swapDto: SwapPositionsDto): Promise<{
        success: boolean;
        photos: import("../entities/photo.entity").Photo[];
    }>;
    update(id: string, updatePhotoDto: UpdatePhotoDto): Promise<import("../entities/photo.entity").Photo>;
    delete(id: string): Promise<{
        message: string;
    }>;
}
