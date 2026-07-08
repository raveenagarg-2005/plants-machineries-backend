// helpers/uploadToGridFS.ts
import { GridFSBucket } from "mongodb";

export const streamToGridFS = (
  bucket: GridFSBucket,
  file: Express.Multer.File,
  uploadedBy: string
): Promise<{ fileId: string; fileName: string }> => {
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(file.originalname, {
      contentType: file.mimetype,
      metadata: {
        uploadedBy,
      },
    });

    uploadStream.end(file.buffer);

    uploadStream.on("finish", () => {
      resolve({
        fileId: uploadStream.id.toString(),
        fileName: uploadStream.filename,
      });
    });

    uploadStream.on("error", (err) => reject(err));
  });
};
