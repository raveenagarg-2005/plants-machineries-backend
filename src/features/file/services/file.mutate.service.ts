import { ClientSession } from "mongoose";
import { IBaseFile } from "../model/file.model";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { FileModel } from "../model/file.model";
import { validateObjectId } from "../../../utils/mongo.helper";


interface ISyncFileReferences {
    existingFileIds: any[];
    incomingFileIds: any[];
    uploadedBy: any,
    session?: any;
}

interface IFileMutationOptions {
    fileId: MongoObjectId | string,
    uploadedBy: MongoObjectId,
    session?: ClientSession
}

interface IFilesMutationOptions {
    fileIds: (MongoObjectId | string)[],
    uploadedBy: MongoObjectId,
    session?: ClientSession
}

class FileMutateServiceClass {
    async getOrphanedFiles(batchSize: number) {
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        const files = await FileModel.find({
            refCount: { $lte: 0 },
            fileMeta: { $exists: true },
            createdAt: { $lt: twoDaysAgo },
        })
            .limit(batchSize)
            .lean<IBaseFile[]>();

        return files;
    }

    async createFile(payload: IBaseFile) {
        if (!payload) return;

        const file = await FileModel.insertOne(payload);
        return {
            _id: file._id,
            path: file?.path,
            fileMeta: file?.fileMeta,
        };
    }

    async createFiles(payload: IBaseFile[]) {
        if (payload.length == 0) return;

        const files = await FileModel.create(payload);
        return files.map((file) => ({
            _id: file._id,
            path: file?.path,
            fileMeta: file?.fileMeta,
        }));
    }

    private async decrementFileRefCount(options: IFileMutationOptions) {
        const { fileId, uploadedBy, session } = options
        await FileModel.updateOne(
            {
                _id: fileId,
                uploadedBy,
                refCount: { $gt: 0 }
            },
            { $inc: { refCount: -1 } },
            { session });
    }

    private async decrementFilesRefCount(options: IFilesMutationOptions) {
        const { fileIds, uploadedBy, session } = options
        console.log(`${fileIds.join(",")} has been discarded now.`)

        if (fileIds.length === 0) return;
        await FileModel.updateMany(
            {
                _id: { $in: fileIds },
                uploadedBy,
                refCount: { $gt: 0 }
            },
            { $inc: { refCount: -1 } },
            { session }
        );
    }

    private async incrementFileRefCount(options: IFileMutationOptions) {
        const { fileId, uploadedBy, session } = options

        await FileModel.updateOne(
            { _id: fileId, uploadedBy },
            { $inc: { refCount: 1 } },
            { session }
        );
    }

    private async incrementFilesRefCount(options: IFilesMutationOptions) {
        const { fileIds, uploadedBy, session } = options

        console.log(`${fileIds.join(",")} has been confirmed now.`)
        if (fileIds.length === 0) return;
        await FileModel.updateMany(
            {
                _id: { $in: fileIds },
                uploadedBy
            },
            { $inc: { refCount: 1 } },
            { session }
        );
    }

    async permanentlyDeleteFiles(options: Omit<IFilesMutationOptions, "uploadedBy">) {
        const { fileIds, session, } = options

        if (fileIds.length === 0) return;
        await FileModel.deleteMany({ _id: { $in: fileIds } }, { session });
    }


    async syncFileReferences(options: ISyncFileReferences) {
        try {
            const { existingFileIds = [], incomingFileIds = [], session, uploadedBy } = options;

            // Nothing to do at all
            if (!existingFileIds.length && !incomingFileIds.length) {
                return [];
            }

            // All existing files removed, nothing incoming
            if (!incomingFileIds.length) {
                await this.decrementFilesRefCount({
                    fileIds: existingFileIds.map(id => id.toString()),
                    uploadedBy,
                    session,
                });
                return [];
            }

            // Convert to string sets (safe ObjectId comparison)
            const existingSet = new Set(
                existingFileIds.filter(Boolean).map(id => id.toString())
            );

            const incomingSet = new Set(
                incomingFileIds.filter(Boolean).map(id => id.toString())
            );

            // Files removed from entity → decrement
            const filesToDelete = [...existingSet].filter(id => !incomingSet.has(id));

            // Files newly added to entity → increment
            const newFileIdsToKeep = [...incomingSet].filter(id => !existingSet.has(id));

            console.log({ filesToDelete, newFileIdsToKeep });

            if (filesToDelete.length) {
                await this.decrementFilesRefCount({
                    fileIds: filesToDelete,
                    uploadedBy,
                    session,
                });
            }

            if (newFileIdsToKeep.length) {
                await this.incrementFilesRefCount({
                    fileIds: newFileIdsToKeep,
                    uploadedBy,
                    session,
                });
            }

            return newFileIdsToKeep.map(id => validateObjectId(id, false));

        } catch (err) {
            console.error("Error during syncing references:", err);
            throw err;
        }
    }


}

const fileMutateService = new FileMutateServiceClass();

export { fileMutateService };
