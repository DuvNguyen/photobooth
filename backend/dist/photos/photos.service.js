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
var PhotosService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PhotosService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const photo_entity_1 = require("../entities/photo.entity");
const cloudinary_service_1 = require("../cloudinary/cloudinary.service");
let PhotosService = PhotosService_1 = class PhotosService {
    photoRepository;
    cloudinaryService;
    logger = new common_1.Logger(PhotosService_1.name);
    constructor(photoRepository, cloudinaryService) {
        this.photoRepository = photoRepository;
        this.cloudinaryService = cloudinaryService;
    }
    async onModuleInit() {
        await this.normalizeCategoryPositions();
    }
    async normalizeCategoryPositions() {
        try {
            const allPhotos = await this.photoRepository.find({
                order: { position: 'ASC', createdAt: 'ASC' },
            });
            const photoItems = allPhotos.filter((p) => p.mediaType === photo_entity_1.MediaType.PHOTO || !p.mediaType);
            const otherItems = allPhotos.filter((p) => p.mediaType && p.mediaType !== photo_entity_1.MediaType.PHOTO);
            const ordered = [...photoItems, ...otherItems];
            for (let i = 0; i < ordered.length; i++) {
                if (ordered[i].position !== i + 1) {
                    await this.photoRepository.update(ordered[i].id, { position: i + 1 });
                }
            }
            this.logger.log('Successfully normalized category photo positions (PHOTO followed by OTHERS)');
        }
        catch (err) {
            this.logger.warn(`Could not normalize photo positions: ${err.message}`);
        }
    }
    getFolderForMediaType(mediaType) {
        if (mediaType === photo_entity_1.MediaType.BIG_PHOTO || mediaType === photo_entity_1.MediaType.LANDSCAPE || mediaType === photo_entity_1.MediaType.VIDEO) {
            return 'photobooth-online/big-photo';
        }
        return 'photobooth-online/photo';
    }
    async findAll() {
        return this.photoRepository.find({
            order: {
                position: 'ASC',
                createdAt: 'DESC',
            },
        });
    }
    async findOne(id) {
        if (!id || id === 'health') {
            throw new common_1.NotFoundException(`Photo with ID ${id} not found`);
        }
        const photo = await this.photoRepository.findOne({ where: { id } }).catch(() => null);
        if (!photo) {
            throw new common_1.NotFoundException(`Photo with ID ${id} not found`);
        }
        return photo;
    }
    async uploadPhoto(file, title, mediaType = photo_entity_1.MediaType.PHOTO) {
        if (!file) {
            throw new common_1.BadRequestException('No file provided for upload');
        }
        if (file.mimetype.startsWith('video/')) {
            mediaType = photo_entity_1.MediaType.VIDEO;
        }
        const folder = this.getFolderForMediaType(mediaType);
        const { url, publicId } = await this.cloudinaryService.uploadFile(file, folder);
        const isPhotoGroup = mediaType === photo_entity_1.MediaType.PHOTO;
        let newPosition = 1;
        if (isPhotoGroup) {
            const lastPhoto = await this.photoRepository
                .createQueryBuilder('photo')
                .where('photo.mediaType = :type OR photo.mediaType IS NULL', { type: photo_entity_1.MediaType.PHOTO })
                .orderBy('photo.position', 'DESC')
                .getOne();
            const insertPos = lastPhoto ? lastPhoto.position + 1 : 1;
            await this.photoRepository
                .createQueryBuilder()
                .update(photo_entity_1.Photo)
                .set({ position: () => 'position + 1' })
                .where('position >= :insertPos', { insertPos })
                .execute();
            newPosition = insertPos;
        }
        else {
            const maxResult = await this.photoRepository
                .createQueryBuilder('photo')
                .select('MAX(photo.position)', 'max')
                .getRawOne();
            newPosition = (maxResult && maxResult.max !== null) ? Number(maxResult.max) + 1 : 1;
        }
        const newPhoto = this.photoRepository.create({
            title: title || '',
            url,
            cloudinaryPublicId: publicId,
            mediaType,
            position: newPosition,
        });
        return this.photoRepository.save(newPhoto);
    }
    async reorder(items) {
        for (const item of items) {
            await this.photoRepository.update(item.id, { position: item.position });
        }
        return { success: true };
    }
    async swapPositions(swapDto) {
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
    async update(id, updatePhotoDto) {
        const photo = await this.findOne(id);
        Object.assign(photo, updatePhotoDto);
        return this.photoRepository.save(photo);
    }
    async delete(id) {
        const photo = await this.findOne(id);
        const isVideo = photo.mediaType === photo_entity_1.MediaType.VIDEO;
        try {
            await this.cloudinaryService.deleteFile(photo.cloudinaryPublicId, isVideo);
        }
        catch (err) {
            this.logger.warn(`Could not delete Cloudinary asset ${photo.cloudinaryPublicId}: ${err.message}`);
        }
        await this.photoRepository.remove(photo);
        return { message: 'Photo deleted successfully' };
    }
};
exports.PhotosService = PhotosService;
exports.PhotosService = PhotosService = PhotosService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(photo_entity_1.Photo)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        cloudinary_service_1.CloudinaryService])
], PhotosService);
//# sourceMappingURL=photos.service.js.map