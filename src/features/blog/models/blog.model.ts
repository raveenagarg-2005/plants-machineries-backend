import { Schema, model, Document, Model } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { fileHelper } from "../../file/helper/file.helper";
import { IFileRefStatics } from "../../file/interfaces/file.interface";

/**
 * @swagger
 * components:
 *   schemas:
 *     Blog:
 *       type: object
 *       required:
 *         - title
 *         - thumbnail
 *         - content
 *         - tags
 *         - author
 *         - category
 *       properties:
 *         _id:
 *           type: string
 *         title:
 *           type: string
 *         thumbnail:
 *           type: string
 *         content:
 *           type: string
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *         author:
 *           type: string
 *         category:
 *           type: string
 *         likes:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               user:
 *                 type: string
 *                 description: User ID (if logged in)
 *               guestId:
 *                 type: string
 *                 description: Guest ID (for anonymous like)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

interface ILike {
  user?: Schema.Types.ObjectId;
  guestId?: string;
  ipAddress?: string;
  _id?: boolean;
}

interface IBlog extends Document {
  title: string;
  category: Schema.Types.ObjectId;
  tags: string[];
  thumbnail: MongoObjectId;
  video_url?: string;
  content: string;
  author: Schema.Types.ObjectId;
  likes: ILike[];
}

const blogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true },

    thumbnail: { type: Schema.Types.ObjectId, ref: "File", required: true },

    video_url: { type: String, default: null },
    content: { type: String, required: true },
    tags: { type: [String], required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    category: {
      type: Schema.Types.ObjectId,
      ref: "BlogCategory",
      required: true,
    },
    likes: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        guestId: String,
        ipAddress: String,
        _id: false,
      },
    ],
  },
  { timestamps: true }
);


blogSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["thumbnail"]
});

export interface IBlogModel
  extends Model<IBlog>,
  IFileRefStatics<IBlog> { }

export const Blog = model<IBlog, IBlogModel>("Blog", blogSchema);
