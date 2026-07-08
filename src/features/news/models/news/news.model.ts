import { Schema, model, Model } from "mongoose";
import { fileHelper } from "@/features/file/helper/file.helper";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { IFileRefStatics } from "@/features/file/interfaces/file.interface";

export interface IMedia {
  url: string;
  platform: "YouTube" | "Vimeo" | "Instagram" | "Twitter" | "Other";
}

export interface INews {
  heading: string;
  thumbnail: MongoObjectId;
  content: string;
  tags: string[];
  news_category: string; // Display category name (e.g., 'projects')
  news_category_id: MongoObjectId; // Foreign key reference
  created_by: MongoObjectId;
  is_sponsored?: boolean;
  sponsored_by?: string;
  estimatedReadTime?: string;
  media?: IMedia;
}

const newsSchema = new Schema<INews>(
  {
    heading: { type: String, required: true, trim: true },
    thumbnail: { ref: "File", type: Schema.Types.ObjectId, required: true, },
    content: { type: String, required: true },
    tags: { type: [String], required: true },

    news_category: { type: String, required: true },

    news_category_id: {
      type: Schema.Types.ObjectId,
      ref: "NewsCategory",
      required: true,
    },

    created_by: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    is_sponsored: { type: Boolean, default: false },
    sponsored_by: { type: String, default: null },

    estimatedReadTime: { type: String },

    media: {
      type: {
        url: { type: String },
        platform: {
          type: String,
          enum: ["YouTube", "Vimeo", "Instagram", "Twitter", "Other"],
        },
      },
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


newsSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["thumbnail"]
});

export interface INewsModel
  extends Model<INews>,
  IFileRefStatics<INews> { }

export const NewsModel = model<INews, INewsModel>("News", newsSchema);
