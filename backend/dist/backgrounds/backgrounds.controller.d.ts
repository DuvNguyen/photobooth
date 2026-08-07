import { BackgroundsService } from './backgrounds.service';
export declare class BackgroundsController {
    private readonly backgroundsService;
    constructor(backgroundsService: BackgroundsService);
    findAll(): Promise<import("../entities/background.entity").Background[]>;
    uploadBackground(file: Express.Multer.File, name?: string): Promise<import("../entities/background.entity").Background>;
    deleteBackground(id: string): Promise<{
        message: string;
    }>;
}
