import mongoose from "mongoose";
import { ENV } from "./env.config";
import { createDefaultAdmin } from "../utils/createDefaultAdmin";

const connectDB = async () => {
  await mongoose.connect(ENV.MONGO_URL);
  createDefaultAdmin();
};

mongoose.connection.on("error", (err) => {
  console.error("MongoDB Error:", err);
});

export default connectDB;
