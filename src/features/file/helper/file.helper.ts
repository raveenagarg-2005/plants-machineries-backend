import { Schema } from "mongoose";
import { fileSyncService } from "../services/file.sync.service";
import {
    IDeleteFileRefInternal,
    IInsertFileRefInternal,
    IUpdateFileRefInternal
} from "../interfaces/file.interface";

class FileHelperClass {
    sanitizeFileName = (name: string) => {
        return name
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "-")
            .replace(/[()]/g, "")
            .replace(/[^a-z0-9.-]/g, "");
    };

    fileRefPlugin = (
        schema: Schema,
        options: { fields: string[] }
    ) => {
        const { fields } = options;

        schema.statics.updateWithFileSync = function (
            params: IUpdateFileRefInternal<any>
        ) {
            return fileSyncService.updateWithFileSync({
                Model: this,
                fields,
                id: params.id,
                updatePayload: params.updatePayload,
                uploadedBy: params.uploadedBy,
                session: params.session,
                filter: params.filter,
                updateOptions: params.updateOptions
            });
        };

        schema.statics.insertWithFileSync = function (
            params: IInsertFileRefInternal<any>
        ) {
            return fileSyncService.insertWithFileSync({
                Model: this,
                fields,
                insertPayload: params.insertPayload,
                uploadedBy: params.uploadedBy,
                session: params.session,
            });
        };

        schema.statics.deleteWithFileSync = function (
            params: IDeleteFileRefInternal<any>
        ) {
            return fileSyncService.deleteWithFileSync({
                Model: this,
                id: params.id,
                fields,
                uploadedBy: params.uploadedBy,
                session: params.session,
                filter: params.filter
            });
        };
    };
}

export const fileHelper = new FileHelperClass();