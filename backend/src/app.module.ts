import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './entities/user.entity';
import { Photo } from './entities/photo.entity';
import { Background } from './entities/background.entity';
import { AuthModule } from './auth/auth.module';
import { PhotosModule } from './photos/photos.module';
import { BackgroundsModule } from './backgrounds/backgrounds.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { HealthModule } from './health/health.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbUrl = configService.get<string>('DATABASE_URL');
        
        if (dbUrl && dbUrl.startsWith('postgres')) {
          return {
            type: 'postgres',
            url: dbUrl,
            entities: [User, Photo, Background],
            synchronize: false, // Schema created, disable auto-sync to preserve DB records
            ssl: dbUrl.includes('neon.tech') || dbUrl.includes('sslmode=require')
              ? { rejectUnauthorized: false }
              : false,
          };
        }

        // Fallback for local testing or dev database
        return {
          type: 'postgres',
          url: dbUrl || 'postgresql://postgres:postgres@localhost:5432/photobooth',
          entities: [User, Photo, Background],
          synchronize: false,
        };
      },
    }),
    AuthModule,
    PhotosModule,
    BackgroundsModule,
    CloudinaryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
