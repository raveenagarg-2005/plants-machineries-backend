import cloudinary from "cloudinary";
import fs from "fs";
import util from "util";
import { ENV } from "../config/env.config";
// Configure Cloudinary
cloudinary.v2.config({
  cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
  api_key: ENV.CLOUDINARY_API_KEY,
  api_secret: ENV.CLOUDINARY_API_SECRET,
});

const unlinkFile = util.promisify(fs.unlink);

export const uploadToCloudinary = async (
  files: Express.Multer.File[],
  folder: string = "machinery"
): Promise<string[]> => {
  try {
    const uploadPromises = files.map(async (file) => {
      const result = await cloudinary.v2.uploader.upload(file.path, {
        folder: folder,
      });

      await unlinkFile(file.path);

      return result.secure_url;
    });

    return await Promise.all(uploadPromises);
  } catch (error) {
    console.log({ error });
    throw new Error("Cloudinary upload failed");
  }
};
