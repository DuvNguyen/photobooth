"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var BackgroundsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackgroundsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const background_entity_1 = require("../entities/background.entity");
const cloudinary_service_1 = require("../cloudinary/cloudinary.service");
let BackgroundsService = BackgroundsService_1 = class BackgroundsService {
    backgroundRepository;
    cloudinaryService;
    logger = new common_1.Logger(BackgroundsService_1.name);
    constructor(backgroundRepository, cloudinaryService) {
        this.backgroundRepository = backgroundRepository;
        this.cloudinaryService = cloudinaryService;
    }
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
    async findAll() {
        return this.backgroundRepository.find({
            order: {
                position: 'ASC',
                createdAt: 'ASC',
            },
        });
    }
    async uploadBackground(file, name) {
        if (!file) {
            throw new common_1.BadRequestException('No background image file provided');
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
    async deleteBackground(id) {
        const bg = await this.backgroundRepository.findOne({ where: { id } });
        if (!bg) {
            throw new common_1.NotFoundException(`Background with ID ${id} not found`);
        }
        if (bg.cloudinaryPublicId) {
            try {
                await this.cloudinaryService.deleteFile(bg.cloudinaryPublicId);
            }
            catch (err) {
                this.logger.warn(`Could not delete Cloudinary asset ${bg.cloudinaryPublicId}: ${err.message}`);
            }
        }
        await this.backgroundRepository.remove(bg);
        return { message: 'Background option deleted successfully' };
    }
};
exports.BackgroundsService = BackgroundsService;
exports.BackgroundsService = BackgroundsService = BackgroundsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(background_entity_1.Background)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        cloudinary_service_1.CloudinaryService])
], BackgroundsService);
//# sourceMappingURL=backgrounds.service.js.map