import { Schema, model, Types, Model } from "mongoose";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { IBaseFile } from "../../../file/model/file.model";
import { fileHelper } from "../../../file/helper/file.helper";
import { IFileRefStatics } from "../../../file/interfaces/file.interface";


export interface IIdentity {
  _id: MongoObjectId
  user: Types.ObjectId;
  country: string; // e.g., 'US', 'IN'
  documentType: string; // validation based on country will be handled outside the schema
  documentFrontId: string;
  unique_id_no: string;
  documentBackId?: string;
  selfieImageId: string;
  documentFrontUrl: MongoObjectId;
  documentBackUrl: MongoObjectId;
  selfieImage: MongoObjectId;
  status: "pending" | "approved" | "rejected";
  rejectReason?: string;
  verifiedAt?: Date;
  createdAt?: Date;
  metadata?: {
    device?: string;
    ip?: string;
    location?: string;
  };
}


export interface IPopulatedIdentity
  extends Omit<IIdentity, "documentFrontUrl" | "documentBackUrl" | "selfieImage"> {
  documentFrontUrl: IBaseFile,
  documentBackUrl: IBaseFile,
  selfieImage: IBaseFile
}
const identityVerificationSchema = new Schema<IIdentity>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    documentType: {
      type: String,
      required: true,
    },
    country: {
      type: String,
      default: "IN"
      // required: true,
    },
    documentFrontId: { type: String },
    unique_id_no: {
      type: String,
      required: [true, "Please Provide Unique Id"],
      unique: true,
    },
    documentBackId: { type: String },
    selfieImageId: { type: String },
    documentFrontUrl: { ref: "File", type: Schema.Types.ObjectId, required: true },
    documentBackUrl: { ref: "File", type: Schema.Types.ObjectId, required: true },
    selfieImage: { ref: "File", type: Schema.Types.ObjectId, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected",],
      default: "pending",
    },
    rejectReason: { type: String, default: null },
    metadata: {
      device: String,
      ip: String,
      location: String,
    },
    verifiedAt: { type: Date },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);


identityVerificationSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["documentFrontUrl", "documentBackUrl", "selfieImage"]
});

interface IIdentityModel
  extends Model<IIdentity>,
  IFileRefStatics<IIdentity> {
}


export const IdentityVerificationModel = model<IIdentity, IIdentityModel>(
  "IdentityVerification",
  identityVerificationSchema
);
