import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";
import { ENV } from "./env.config";
let bucket: GridFSBucket | null = null;
let isConnected = false;

export const initGridFS = async (): Promise<void> => {
  if (bucket) return;

  if (!ENV.MONGO_URL) {
    throw new Error("Mongo URI missing");
  }

  if (!isConnected) {
    await mongoose.connect(ENV.MONGO_URL);
    isConnected = true;
  }

  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("Database connection not established.");
  }

  bucket = new mongoose.mongo.GridFSBucket(db, {
    bucketName: "uploads",
  });

  console.log("✅ GridFS initialized");
};

export const getGridFSBucket = async (): Promise<GridFSBucket> => {
  if (!bucket) {
    await initGridFS();
  }

  if (!bucket) throw new Error("GridFS not initialized");

  return bucket;
};
