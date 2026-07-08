import { Agenda } from "agenda";
import { MongoBackend } from "@agendajs/mongo-backend";
import mongoose from "mongoose";

let agenda: Agenda;

const MAX_RETRIES = 5;

export const startAgenda = async () => {
    if (!mongoose.connection.db) {
        throw new Error("MongoDB must be connected before starting Agenda");
    }

    agenda = new Agenda({
        backend: new MongoBackend({
            mongo: mongoose.connection.db,
            collection: "jobs",
        }),
        processEvery: "3 seconds",
        maxConcurrency: 20,
    });

    agenda.on("fail", async (err, job: any) => {
        const retries = job.attrs.failCount || 0;

        if (retries < MAX_RETRIES) {
            const delay = Math.pow(2, retries) * 60000;
            job.schedule(new Date(Date.now() + delay));
            await job.save();
        } else {
            job.attrs.data = {
                ...job.attrs.data,
                deadLetter: true,
                deadLetterReason: err.message,
                deadLetterDate: new Date(),
            };
            await job.save();
        }
    });

    await agenda.start();
    console.log("✅ Agenda scheduler started");
};

export const getAgenda = () => {
    if (!agenda) {
        throw new Error("Agenda not initialized");
    }
    return agenda;
};