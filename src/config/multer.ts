import multer from "multer";

const storage = multer.memoryStorage();

export const createMulterConfig = (
    fileSize: number,
    fileCount: number
) => {
    return multer({
        storage,
        limits: {
            fileSize,
            files: fileCount,
        },
    })
};