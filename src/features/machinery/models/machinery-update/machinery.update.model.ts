import mongoose, { Schema, Model } from "mongoose";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { IBaseFile } from "@/features/file/model/file.model";
import { IFileRefStatics } from "../../../file/interfaces/file.interface";
import { MACHINERY_UPDATE_MODEL_ENUMS, MachineryUpdateFields, MachineryUpdateStatus } from "./machinery.update.model.enum";
import { fileHelper } from "@/features/file/helper/file.helper";


export type IBaseMachineryUpdate = {
    _id: MongoObjectId;
    machineryId: MongoObjectId;
    price: number;
    images?: MongoObjectId[];
    videos?: string[];
    thumbnail?: MongoObjectId;
    verificationStatus: MachineryUpdateStatus;

    rejectedReason?: string;
    rejectedFields: MachineryUpdateFields[],
    changedFields: MachineryUpdateFields[]
    applicationSubmittedAt: Date;
    verifiedAt?: Date;
    rejectedAt?: Date;
};


export interface IPopulatedMachineryUpdate extends Omit<IBaseMachineryUpdate, "thumbnail" | "images"> {
    _id: MongoObjectId,
    thumbnail: IBaseFile,
    images: IBaseFile[]
}

const machineryUpdateSchema = new Schema<IBaseMachineryUpdate>(
    {
        machineryId: {
            type: Schema.Types.ObjectId,
            ref: "Machinery",
            required: true,
            index: true,
        },

        price: {
            type: Number,
        },

        images: {
            ref: "File",
            type: [Schema.Types.ObjectId],
            default: null
        },

        videos: {
            type: [String],
        },
        thumbnail: {
            ref: "File",
            type: Schema.Types.ObjectId,
            default: null
        },
        changedFields: {
            type: [String],
            enum: Object.values(MACHINERY_UPDATE_MODEL_ENUMS.CHANGE_FIELDS)
        },
        rejectedFields: {
            type: [String],
            enum: Object.values(MACHINERY_UPDATE_MODEL_ENUMS.REJECTED_FIELDS)
        },

        verificationStatus: {
            type: String,
            enum: Object.values(MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS),
            default: MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS.PENDING,
            index: true,
        },

        rejectedReason: {
            type: String,
            trim: true,
        },

        applicationSubmittedAt: {
            type: Date,
            default: Date.now,
            index: true,
        },

        verifiedAt: {
            type: Date,
        },

        rejectedAt: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);


machineryUpdateSchema.plugin(fileHelper.fileRefPlugin, {
    fields: ["images", "thumbnail"]
});

interface IMachineryUpdateModel
    extends Model<IBaseMachineryUpdate>,
    IFileRefStatics<IBaseMachineryUpdate> {
}


export const MachineryUpdateModel = mongoose.model<IBaseMachineryUpdate, IMachineryUpdateModel>("MachineryUpdate", machineryUpdateSchema);