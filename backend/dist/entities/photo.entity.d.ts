export declare enum MediaType {
    PHOTO = "PHOTO",
    BIG_PHOTO = "BIG_PHOTO",
    LANDSCAPE = "LANDSCAPE",
    VIDEO = "VIDEO"
}
export declare class Photo {
    id: string;
    title?: string;
    url: string;
    cloudinaryPublicId: string;
    mediaType: MediaType;
    position: number;
    createdAt: Date;
    updatedAt: Date;
}
