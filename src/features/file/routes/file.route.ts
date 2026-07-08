import { Router } from "express";
import { fileUploadMiddleware } from "../middleware/file.upload.middleware";
import { fileUploadController } from "../controller/file.controller";

const router = Router();
router.post(
    "/multiple",
    fileUploadMiddleware.processUploadResources({
        fieldName: "files",
        maxSizePerFileMB: 10,
        maxFileCount: 50,
    }),
    fileUploadController.uploadResources

);

export default router;
