const fs = require('fs');
const path = require('path');
const { v2: cloudinary } = require('cloudinary');
const { Client } = require('pg');

// Read backend/.env
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envConfig = require('dotenv').parse(fs.readFileSync(envPath));
  for (const k in envConfig) {
    process.env[k] = envConfig[k];
  }
}

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const pngDir = path.join(__dirname, '../../frontend/public/png');

// Photos list mapping matching page.tsx default photos
const defaultPhotos = [
  { file: 'photobooth1.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth2.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth3.png', mediaType: 'PHOTO' },
  { file: 'photobooth4.png', mediaType: 'PHOTO' },
  { file: 'photobooth8.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth9.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth10.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth5.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth15.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth16.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth18.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth19.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth22.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth23.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth24.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth25.JPG', mediaType: 'PHOTO' },
  { file: 'photoboothSingle1.JPG', mediaType: 'PHOTO' },
  { file: 'photoboothSingle2.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth27.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth28.JPG', mediaType: 'PHOTO' },
  { file: 'photobooth30.JPG', mediaType: 'PHOTO' },

  { file: 'photobooth6.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth7.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth11.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth12.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth13.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth17.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth20.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth14.JPG', mediaType: 'LANDSCAPE' },
  { file: 'photobooth21.mp4', mediaType: 'VIDEO' },
  { file: 'photobooth26.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth29.JPG', mediaType: 'BIG_PHOTO' },
  { file: 'photobooth31.JPG', mediaType: 'BIG_PHOTO' },
];

const defaultBackgrounds = [
  { file: 'fullSreenBackGround1.jpg', name: 'Wallpaper 1' },
  { file: 'fullSreenBackGround2.jpg', name: 'Wallpaper 2' },
  { file: 'PinkGridBackGround.jpg', name: 'Pink Grid' },
];

async function runSeed() {
  console.log('🚀 Connecting to Neon PostgreSQL...');
  const pgClient = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await pgClient.connect();
  console.log('✅ Connected to Neon DB.');

  // Create tables if not existing
  await pgClient.query(`
    CREATE TABLE IF NOT EXISTS "photos" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "title" varchar DEFAULT '',
      "url" varchar NOT NULL,
      "cloudinaryPublicId" varchar,
      "mediaType" varchar DEFAULT 'PHOTO',
      "position" integer DEFAULT 0,
      "createdAt" TIMESTAMP DEFAULT now(),
      "updatedAt" TIMESTAMP DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "backgrounds" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "name" varchar NOT NULL,
      "url" varchar NOT NULL,
      "cloudinaryPublicId" varchar,
      "position" integer DEFAULT 0,
      "createdAt" TIMESTAMP DEFAULT now(),
      "updatedAt" TIMESTAMP DEFAULT now()
    );
  `);

  console.log('🧹 Clearing old demo DB records...');
  await pgClient.query('DELETE FROM "photos";');
  await pgClient.query('DELETE FROM "backgrounds";');

  console.log('📤 Uploading local photos to Cloudinary folder "photobooth-online"...');
  let photoPos = 1;

  for (const item of defaultPhotos) {
    const filePath = path.join(pngDir, item.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️ File not found: ${item.file}`);
      continue;
    }

    const isVideo = item.mediaType === 'VIDEO' || item.file.endsWith('.mp4');
    const resourceType = isVideo ? 'video' : 'image';
    const folder = (item.mediaType === 'BIG_PHOTO' || item.mediaType === 'LANDSCAPE' || item.mediaType === 'VIDEO')
      ? 'photobooth-online/big-photo'
      : 'photobooth-online/photo';

    try {
      console.log(`⏳ Uploading ${item.file} (${resourceType}) to ${folder}...`);
      const result = await cloudinary.uploader.upload(filePath, {
        folder,
        resource_type: resourceType,
      });

      console.log(`✅ Uploaded ${item.file} -> ${result.secure_url}`);

      await pgClient.query(
        `INSERT INTO "photos" (title, url, "cloudinaryPublicId", "mediaType", position) VALUES ($1, $2, $3, $4, $5)`,
        [item.file, result.secure_url, result.public_id, item.mediaType, photoPos++]
      );
    } catch (err) {
      console.error(`❌ Error uploading ${item.file}:`, err.message);
    }
  }

  console.log('🖼️ Uploading backgrounds to Cloudinary folder "photobooth-online/backgrounds"...');
  let bgPos = 1;
  for (const bg of defaultBackgrounds) {
    const bgPath = path.join(pngDir, bg.file);
    if (!fs.existsSync(bgPath)) continue;

    try {
      console.log(`⏳ Uploading background ${bg.name}...`);
      const result = await cloudinary.uploader.upload(bgPath, {
        folder: 'photobooth-online/backgrounds',
        resource_type: 'image',
      });

      console.log(`✅ Uploaded background ${bg.name} -> ${result.secure_url}`);

      await pgClient.query(
        `INSERT INTO "backgrounds" (name, url, "cloudinaryPublicId", position) VALUES ($1, $2, $3, $4)`,
        [bg.name, result.secure_url, result.public_id, bgPos++]
      );
    } catch (err) {
      console.error(`❌ Error uploading background ${bg.name}:`, err.message);
    }
  }

  console.log('🎉 ALL LOCAL MEDIA PUSHED TO CLOUDINARY AND SEEDED TO NEON POSTGRESQL DB!');
  await pgClient.end();
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
