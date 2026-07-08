import { Schema, model, Model } from "mongoose";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { IFileRefStatics } from "@/features/file/interfaces/file.interface";
import { fileHelper } from "@/features/file/helper/file.helper";


export interface IMachinerySubCategory {
  _id: MongoObjectId;
  name: string;
  description?: string;
  image: MongoObjectId;
  isEnable?: boolean;
}

const subCategorySchema = new Schema<IMachinerySubCategory>(
  {
    name: { type: String, required: true, lowercase: true },
    description: { type: String, trim: true },
    image: { type: Schema.Types.ObjectId, ref: 'File', required: true },
    isEnable: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

subCategorySchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["image"]
});

interface IMachinerySubCategoryModel
  extends Model<IMachinerySubCategory>,
  IFileRefStatics<IMachinerySubCategory> {
}

export const MachinerySubCategoryModel = model<IMachinerySubCategory, IMachinerySubCategoryModel>(
  "SubCategory",
  subCategorySchema
);
