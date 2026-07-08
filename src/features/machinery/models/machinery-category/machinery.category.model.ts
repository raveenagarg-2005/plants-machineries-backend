import { Schema, model, Document, Model } from "mongoose";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { fileHelper } from "../../../file/helper/file.helper";
import { IFileRefStatics } from "../../../file/interfaces/file.interface";

export interface IMachineryCategory extends Document {
  name: string;
  description?: string;
  image: MongoObjectId;
  isEnable?: boolean;
  subCategoryId: MongoObjectId[];
}

const machineryCategorySchema = new Schema<IMachineryCategory>(
  {
    name: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true },
    image: { ref: "File", required: true, type: Schema.Types.ObjectId },
    isEnable: { type: Boolean, default: true },
    subCategoryId: [
      {
        type: Schema.Types.ObjectId,
        ref: "SubCategory",
      },
    ],
  },
  {
    timestamps: true,
  }
);


machineryCategorySchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["image"]
});

interface ICategoryModel
  extends Model<IMachineryCategory>,
  IFileRefStatics<IMachineryCategory> {
}


export const MachineryCategoryModel = model<IMachineryCategory, ICategoryModel>("Category", machineryCategorySchema);
