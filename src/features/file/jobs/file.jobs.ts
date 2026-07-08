import { getAgenda } from "../../../config/agenda";
import { fileCleanupService } from "../services/file.cleanup.service";

export class FileCleanupJob {
    private static readonly JOB_NAME = "cleanup_unused_files_s3";

    private static define() {
        const agenda = getAgenda();

        agenda.define(
            FileCleanupJob.JOB_NAME,
            fileCleanupService.cleanupUnusedFiles
        );

        // console.log(`📌 Job defined: ${FileCleanupJob.JOB_NAME}`);
    }

    private static async scheduleDaily() {
        const agenda = getAgenda();

        try {
            await agenda.cancel({ name: FileCleanupJob.JOB_NAME });

            await agenda.every("0 2 * * *", FileCleanupJob.JOB_NAME);

            console.log(
                `✅ Scheduled ${FileCleanupJob.JOB_NAME} to run daily at 2 AM`
            );
        } catch (error) {
            console.error(
                `❌ Error scheduling ${FileCleanupJob.JOB_NAME}`,
                error
            );
        }
    }


    static async init() {
        this.define();
        await this.scheduleDaily();
    }

    static async triggerNow() {
        const agenda = getAgenda();

        try {
            await agenda.now(FileCleanupJob.JOB_NAME);
            console.log(`⚡ Triggered ${FileCleanupJob.JOB_NAME}`);
        } catch (error) {
            console.error(
                `❌ Error triggering ${FileCleanupJob.JOB_NAME}`,
                error
            );
            throw error;
        }
    }
}