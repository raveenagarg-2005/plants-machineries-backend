import multer from "multer";

// Store files in memory to stream to GridFS
const storage = multer.memoryStorage();

export const gridFSUploader = multer({
  storage,
}).fields([
  { name: "documentFront", maxCount: 1 },
  { name: "documentBack", maxCount: 1 },
  { name: "selfie", maxCount: 1 },
]);
