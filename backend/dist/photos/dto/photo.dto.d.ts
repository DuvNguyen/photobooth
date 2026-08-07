import { MediaType } from '../../entities/photo.entity';
export declare class UpdatePhotoDto {
    title?: string;
    mediaType?: MediaType;
    position?: number;
}
export declare class ReorderItemDto {
    id: string;
    position: number;
}
export declare class ReorderPhotosDto {
    items: ReorderItemDto[];
}
export declare class SwapPositionsDto {
    id1: string;
    id2: string;
}
