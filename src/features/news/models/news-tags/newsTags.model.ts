// models/NewsTag.ts
import { Schema, model } from "mongoose";

export interface INewsTag {
  name: string;
}

const newsTagSchema = new Schema<INewsTag>(
  {
    name: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true }
);

export const NewsTagModel = model<INewsTag>("NewsTag", newsTagSchema);
