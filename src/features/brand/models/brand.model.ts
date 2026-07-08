import mongoose, { Model, Schema } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { fileHelper } from "../../file/helper/file.helper";
import { IFileRefStatics } from "../../file/interfaces/file.interface";

interface IBrand {
  name: string;
  image: MongoObjectId;
  details: string;
}

const BrandSchema = new Schema<IBrand>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    image: {
      ref: "File",
      type: mongoose.Schema.ObjectId,
      required: true
    },
    details: {
      type: String,
    },
  },
  { timestamps: true }
);


BrandSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["image"]
});

interface IBrandModel
  extends Model<IBrand>,
  IFileRefStatics<IBrand> {
}

export const BrandModel = mongoose.model<IBrand, IBrandModel>("Brand", BrandSchema);

