import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum MediaType {
  PHOTO = 'PHOTO',
  BIG_PHOTO = 'BIG_PHOTO',
  LANDSCAPE = 'LANDSCAPE',
  VIDEO = 'VIDEO',
}

@Entity('photos')
export class Photo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  title?: string;

  @Column()
  url: string;

  @Column()
  cloudinaryPublicId: string;

  @Column({ type: 'varchar', default: MediaType.PHOTO })
  mediaType: MediaType;

  @Column({ type: 'int', default: 0 })
  position: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
