import mongoose, { Schema } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";

export const FILE_VISIBILITY = {
    PUBLIC: "public",
    PRIVATE: "private"
} as const


export type FileVisibility =
    typeof FILE_VISIBILITY[keyof typeof FILE_VISIBILITY];

export interface IBaseFile {
    _id: MongoObjectId;
    path: string;
    refCount: number;
    fileMeta: {
        name: string;
        extension: string;
        directory: string;
    };
    uploadedBy: MongoObjectId;
    visibility: FileVisibility
}

export const FileSchema = new Schema<IBaseFile>(
    {
        path: { type: String, required: true },
        refCount: {
            type: Number,
            default: 0,
        },

        fileMeta: {
            name: String,
            extension: String,
            directory: String,
        },
        uploadedBy: {
            ref: "User",
            type: Schema.Types.ObjectId,
        },

        visibility: {
            type: String,
            enum: Object.values(FILE_VISIBILITY),
            default: FILE_VISIBILITY.PRIVATE,
        }
    },

    {
        timestamps: true,
    }
);

FileSchema.index({ refCount: 1, createdAt: 1 });
FileSchema.index({ uploadedBy: 1 });

export const FileModel = mongoose.model<IBaseFile>("File", FileSchema);