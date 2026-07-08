import { Request, Response } from "express-serve-static-core";
import { fileUploadService } from "../services/file.upload.service";

class FileUploadControllerClass {
  private get currentDate() {
    return new Date();
  }

  async uploadResources(req: Request, res: Response) {
    const user = req.user!;
    const tempIds = req.body.tempIds;

    const files = req.files as Express.Multer.File[];
    const filesInDB = await fileUploadService.uploadResources({
      files,
      uploadedBy: user._id,
      tempIds,
    });

    return res.sendApiResponse({
      data: filesInDB,
      message: "Files inserted successfully",
    });
  }
}

export const fileUploadController = new FileUploadControllerClass();
