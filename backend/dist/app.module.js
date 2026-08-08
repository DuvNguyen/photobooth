"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const user_entity_1 = require("./entities/user.entity");
const photo_entity_1 = require("./entities/photo.entity");
const background_entity_1 = require("./entities/background.entity");
const auth_module_1 = require("./auth/auth.module");
const photos_module_1 = require("./photos/photos.module");
const backgrounds_module_1 = require("./backgrounds/backgrounds.module");
const cloudinary_module_1 = require("./cloudinary/cloudinary.module");
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: '.env',
            }),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (configService) => {
                    const dbUrl = configService.get('DATABASE_URL');
                    if (dbUrl && dbUrl.startsWith('postgres')) {
                        return {
                            type: 'postgres',
                            url: dbUrl,
                            entities: [user_entity_1.User, photo_entity_1.Photo, background_entity_1.Background],
                            synchronize: false,
                            ssl: dbUrl.includes('neon.tech') || dbUrl.includes('sslmode=require')
                                ? { rejectUnauthorized: false }
                                : false,
                        };
                    }
                    return {
                        type: 'postgres',
                        url: dbUrl || 'postgresql://postgres:postgres@localhost:5432/photobooth',
                        entities: [user_entity_1.User, photo_entity_1.Photo, background_entity_1.Background],
                        synchronize: false,
                    };
                },
            }),
            auth_module_1.AuthModule,
            photos_module_1.PhotosModule,
            backgrounds_module_1.BackgroundsModule,
            cloudinary_module_1.CloudinaryModule,
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map