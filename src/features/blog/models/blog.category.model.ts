import { Schema, model, Document } from "mongoose";
// import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { Model } from "mongoose";
import { IFileRefStatics } from "../../file/interfaces/file.interface";
import { fileHelper } from "../../file/helper/file.helper";

/**
 * @swagger
 * components:
 *   schemas:
 *     BlogCategory:
 *       type: object
 *       required:
 *         - heading
 *         - sub_heading
 *         - thumbnail
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated ID of the blog category
 *         heading:
 *           type: string
 *           description: Main heading or title of the blog category
 *         sub_heading:
 *           type: string
 *           description: Sub-heading or description of the category
 *         thumbnail:
 *           type: string
 *           description: Thumbnail image URL for the category
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 */

interface IBlogCategory extends Document {
  heading: string;
  sub_heading: string;
  thumbnail: MongoObjectId;
}

const blogCategorySchema = new Schema<IBlogCategory>(
  {
    heading: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sub_heading: { type: String, required: true },
    thumbnail: { type: Schema.Types.ObjectId, ref: "File", required: true },

  },
  { timestamps: true }
);


blogCategorySchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["thumbnail"]
});

export interface IBlogCategoryModelSchema
  extends Model<IBlogCategory>,
  IFileRefStatics<IBlogCategory> { }

export const BlogCategoryModel = model<IBlogCategory, IBlogCategoryModelSchema>(
  "BlogCategory",
  blogCategorySchema
);
