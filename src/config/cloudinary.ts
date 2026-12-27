import fs from 'fs/promises';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function uploadToCloudinary(localFilePath: string): Promise<string> {
  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder: 'announcements',
    });
    return result.secure_url;
  } finally {
    await fs.unlink(localFilePath).catch(() => {});
  }
}
