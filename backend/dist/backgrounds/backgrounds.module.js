"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackgroundsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const background_entity_1 = require("../entities/background.entity");
const backgrounds_service_1 = require("./backgrounds.service");
const backgrounds_controller_1 = require("./backgrounds.controller");
const cloudinary_module_1 = require("../cloudinary/cloudinary.module");
let BackgroundsModule = class BackgroundsModule {
};
exports.BackgroundsModule = BackgroundsModule;
exports.BackgroundsModule = BackgroundsModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([background_entity_1.Background]), cloudinary_module_1.CloudinaryModule],
        providers: [backgrounds_service_1.BackgroundsService],
        controllers: [backgrounds_controller_1.BackgroundsController],
        exports: [backgrounds_service_1.BackgroundsService],
    })
], BackgroundsModule);
//# sourceMappingURL=backgrounds.module.js.map