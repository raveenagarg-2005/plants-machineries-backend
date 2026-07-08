import { Schema, model } from "mongoose";

export interface INewsCategory {
  name: string;
  type_of_news: string;
}

const newsCategorySchema = new Schema<INewsCategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    type_of_news: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
  },
  { timestamps: true }
);



export const NewsCategoryModel = model<INewsCategory>("NewsCategory", newsCategorySchema);
