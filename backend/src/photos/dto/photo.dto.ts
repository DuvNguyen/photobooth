import { IsNotEmpty, IsOptional, IsEnum, IsNumber, IsArray, ValidateNested, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { MediaType } from '../../entities/photo.entity';

export class UpdatePhotoDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType;

  @IsOptional()
  @IsNumber()
  position?: number;
}

export class ReorderItemDto {
  @IsNotEmpty()
  @IsString()
  id: string;

  @IsNotEmpty()
  @IsNumber()
  position: number;
}

export class ReorderPhotosDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderItemDto)
  items: ReorderItemDto[];
}

export class SwapPositionsDto {
  @IsNotEmpty()
  @IsString()
  id1: string;

  @IsNotEmpty()
  @IsString()
  id2: string;
}
