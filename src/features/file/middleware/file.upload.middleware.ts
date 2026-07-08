import { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { createMulterConfig } from "../../../config/multer";
import { ApiError } from "../../../helper/error-handler/ApiError";

type SingleFieldUpload = {
  fieldName: string;
  fields?: never;
  maxSizePerFileMB?: number;
  maxFileCount?: number;
};

type MultiFieldUpload = {
  fields: {
    name: string;
    maxCount: number;
    required: boolean;
  }[];
  fieldName?: never;
  maxSizePerFileMB?: number;
  maxFileCount?: never;
};

type UploadOptions = SingleFieldUpload | MultiFieldUpload;

class FileUploadMiddlewareClass {
  processUploadResources(options: UploadOptions) {

    const { maxSizePerFileMB = 15 } = options;

    let totalFilesAllowed = 0;
    let uploadMiddleware;

    // MULTI-FIELD MODE

    if (options.fields) {
      const { fields } = options || {};
      totalFilesAllowed = fields.reduce(
        (sum, field) => sum + field.maxCount,
        0,
      );

      const multerInstance = createMulterConfig(
        maxSizePerFileMB * 1024 * 1024,
        totalFilesAllowed,
      );

      uploadMiddleware = multerInstance.fields(fields);
    }

    // SINGLE - FIELD MODE
    else {
      totalFilesAllowed = options.maxFileCount ?? 30;

      const multerInstance = createMulterConfig(
        maxSizePerFileMB * 1024 * 1024,
        totalFilesAllowed,
      );

      uploadMiddleware = multerInstance.array(
        options.fieldName,
        totalFilesAllowed,
      );
    }

    return (req: Request, res: Response, next: NextFunction) => {

      uploadMiddleware(req, res, (err: any) => {
        /* ---------- HANDLE MULTER ERROR ---------- */
        // console.log({ files: req.files, body: tempIds });

        // return next(new ApiError(400, "test"));

        if (err) {
          let message = "Upload failed.";

          if (err instanceof MulterError) {
            switch (err.code) {
              case "LIMIT_FILE_SIZE":
                message = `File too large. Maximum allowed size is ${maxSizePerFileMB} MB per file.`;
                break;

              case "LIMIT_FILE_COUNT":
                message = `Too many files uploaded. Maximum allowed is ${totalFilesAllowed} files.`;
                break;

              case "LIMIT_UNEXPECTED_FILE":
                if ("fields" in options) {
                  const expectedFields = options
                    .fields!.map((f) => `${f.name} (max: ${f.maxCount})`)
                    .join(", ");

                  message = `Unexpected field "${err.field}". Expected fields: ${expectedFields}.`;
                } else {
                  message = `Unexpected field "${err.field}". Expected field: "${options.fieldName}" (max: ${totalFilesAllowed}).`;
                }

                break;

              case "LIMIT_PART_COUNT":
                message = "Too many parts in the request.";
                break;

              case "LIMIT_FIELD_KEY":
                message = "Field name too long.";
                break;

              case "LIMIT_FIELD_COUNT":
                message = "Too many form fields.";
                break;

              default:
                message = err.message;
            }
          }

          return next(new ApiError(400, message));
        }

        /* ---------- VALIDATE FILES EXIST ---------- */
        if (options.fields) {
          const files = req.files as Record<string, Express.Multer.File[]>;
          const requiredFileCount = options.fields.reduce((acc, next) => {
            let count = 0;
            if (next.required) count = 1;
            return (acc += count);
          }, 0);
          if (Object.keys(files).length < requiredFileCount) {
            return next(
              new ApiError(
                400,
                ` files were incorrectly uploaded expecting ${requiredFileCount} files.`,
              ),
            );
          }

          for (const field of options.fields) {
            const uploadedFiles = files[field.name];

            // If required and missing
            if (
              field.required &&
              (!uploadedFiles || uploadedFiles.length === 0)
            ) {
              return next(new ApiError(400, `${field.name} is required.`));
            }

            // Extra safety (should not happen if multer configured correctly)
            if (uploadedFiles && uploadedFiles.length > field.maxCount) {
              return next(
                new ApiError(
                  400,
                  `${field.name} allows maximum ${field.maxCount} file(s).`,
                ),
              );
            }
          }
        }
        return next();
      });
    };
  }
}

export const fileUploadMiddleware = new FileUploadMiddlewareClass();
