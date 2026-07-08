import pathModule from "path";
import { ENV } from "../../../config/env.config";
import { IBaseFile } from "../model/file.model";
import { fileMutateService } from "./file.mutate.service";
import { fileHelper } from "../helper/file.helper";
import s3Client from "../../../config/s3Client";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
interface IUploadResources {
  files: Express.Multer.File[];
  uploadedBy: MongoObjectId;
  tempIds?: string[];
}
class FileUploadServiceClass {
  uploadResources = async (options: IUploadResources) => {
    const { files, uploadedBy, tempIds } = options || {};
    // console.log({ tempIds });
    if (!files || files.length == 0) {
      throw new ApiError(400, "No file provide to upload");
    }

    const filePromises = files.map(async (file, index) => {
      const tempId = Array.isArray(tempIds) ? tempIds[index] : tempIds;

      const originalname = fileHelper.sanitizeFileName(file.originalname);
      const extension = pathModule.extname(originalname);
      const baseFileName = pathModule.basename(originalname, extension);

      const uniqueFileName = `${Date.now()}-${baseFileName}${extension}`;
      const folderPath = `spm/${ENV.NODE_ENV}`;

      const fileKey = `${folderPath}/${uniqueFileName}`;
      const path = `https://${ENV.STORAGE_BUCKET_NAME}.${ENV.STORAGE_REGION}.digitaloceanspaces.com/${fileKey}`;
      // const path = `${ENV.S3_DEFAULT_PATH}/${fileKey}`;

      const command = new PutObjectCommand({
        Bucket: ENV.STORAGE_BUCKET_NAME,
        Key: fileKey,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: "public-read",
      });

      const fileMeta = {
        name: baseFileName,
        extension: extension,
        directory: fileKey,
      };

      await s3Client.send(command);
      // const path = `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
      return { path, fileMeta, tempId };
    });

    const uploadedFileLocations = await Promise.all(filePromises);

    const bulkPayload = uploadedFileLocations.map((file) => ({
      ...file,
      uploadedBy,
    }));

    const filesInDB =
      (await fileMutateService.createFiles(
        bulkPayload as unknown as IBaseFile[],
      )) || [];

    return filesInDB.map((dbFile, index) => ({
      ...dbFile,
      tempId: uploadedFileLocations[index].tempId,
    }));
  };
}
export const fileUploadService = new FileUploadServiceClass();
