import { fileMutateService } from "./file.mutate.service";
import { fileTransformService } from "./file.transform.services";
import {
  IDeleteFileRefInternal,
  IInsertFileRefInternal,
  IUpdateFileRefInternal,
} from "../interfaces/file.interface";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { requireSession } from "../../../utils/mongo.helper";

export class FileSyncService {
  async updateWithFileSync<T extends Record<string, any>>(
    params: IUpdateFileRefInternal<T>,
  ): Promise<T> {
    console.log("[FileSync-update] Service triggered");

    const {
      Model,
      fields,
      id,
      updatePayload,
      uploadedBy,
      session,
      filter,
      updateOptions,
    } = params;

    const query = filter || { _id: id };

    requireSession(session);

    const oldDoc = await Model.findOne(query)
      .select(fields.join(" "))
      .lean()
      .session(session);

    if (!oldDoc) {
      throw new ApiError(404, "Document not found");
    }

    const updatedDoc = await Model.findOneAndUpdate(
      query,
      updatePayload,
      {
        new: true,
        runValidators: true,
        session,
        ...(updateOptions || {}),
      }
    ).lean();

    if (!updatedDoc) {
      throw new ApiError(500, "Failed to update document");
    }

    const oldIds = fileTransformService.extractFileIds(oldDoc, fields);
    const newIds = fileTransformService.extractFileIds(updatedDoc, fields);

    await fileMutateService.syncFileReferences({
      existingFileIds: oldIds,
      incomingFileIds: newIds,
      uploadedBy: uploadedBy,
      session,
    });

    return updatedDoc as T;
  }
  async insertWithFileSync<T extends Record<string, any>>(
    params: IInsertFileRefInternal<T>,
  ): Promise<T[]> {
    console.log("[FileSync-insert] Service triggered");
    const { Model, fields, insertPayload, uploadedBy, session } = params;

    // if (!session) {
    //   throw new ApiError(400, "Database session is required");
    // }
    requireSession(session);

    const createdDocs = await Model.create(insertPayload, { session });

    if (
      !createdDocs ||
      (Array.isArray(createdDocs) && createdDocs.length === 0)
    ) {
      throw new ApiError(500, "Failed to insert document(s)");
    }
    const docsArray = Array.isArray(createdDocs) ? createdDocs : [createdDocs];

    const newIds = fileTransformService.extractFileIds(docsArray, fields);

    await fileMutateService.syncFileReferences({
      existingFileIds: [],
      incomingFileIds: newIds,
      uploadedBy: uploadedBy,
      session,
    });

    const plainDocs = docsArray.map((doc) =>
      typeof doc.toObject === "function" ? doc.toObject() : doc
    );

    return plainDocs as T[];
  }
  async deleteWithFileSync<T extends Record<string, any>>(
    params: IDeleteFileRefInternal<T>,
  ): Promise<T> {
    console.log("[FileSync-delete] Service triggered");

    const { Model, fields, id, uploadedBy, session } = params;
    // if (!session) {
    //   throw new ApiError(400, "Database session is required");
    // }
    requireSession(session);

    const oldDoc = await Model.findById(id)
      .select(fields.join(" "))
      .lean()
      .session(session);

    if (!oldDoc) {
      throw new ApiError(404, "Document not found");
    }

    const fileIds = fileTransformService.extractFileIds(oldDoc, fields);

    const deletedDoc = await Model.findByIdAndDelete(id, { session }).lean();

    if (!deletedDoc) {
      throw new ApiError(500, "Failed to delete document");
    }

    await fileMutateService.syncFileReferences({
      existingFileIds: fileIds,
      incomingFileIds: [],
      uploadedBy: uploadedBy,
      session,
    });


    return deletedDoc as T;
  }
}

export const fileSyncService = new FileSyncService();

// const oldIds = fileTransformService.extractFileIds(oldDoc, fields);

