import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { ENV } from "../../../config/env.config";
import s3Client from "../../../config/s3Client";
import { fileMutateService } from "./file.mutate.service";


class FileCleanupServiceClass {

    async cleanupUnusedFiles() {
        const files = await fileMutateService.getOrphanedFiles(75)
        if (files.length === 0) return;
        const fileKeys = files.map((file) => {
            return { Key: file?.fileMeta?.directory };
        });

        const command = new DeleteObjectsCommand({
            Bucket: ENV.STORAGE_BUCKET_NAME,
            Delete: {
                Objects: fileKeys,
                // Quiet: true,
            },
        });

        await s3Client.send(command);
        const destroyableIds = files.map((file) => file._id);
        await fileMutateService.permanentlyDeleteFiles({ fileIds: destroyableIds });
    }


}


const fileCleanupService = new FileCleanupServiceClass();
export { fileCleanupService };