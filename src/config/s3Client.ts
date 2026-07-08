import { S3Client } from "@aws-sdk/client-s3";
import { ENV } from "./env.config";

const accessKeyId = ENV.STORAGE_ACCESS_KEY_ID;
const secretAccessKey = ENV.STORAGE_SECRET_ACCESS_KEY;
const region = ENV.STORAGE_REGION;
const endpoint = ENV.STORAGE_ENDPOINT;

if (!accessKeyId || !secretAccessKey || !region || !endpoint) {
    throw new Error("DigitalOcean Spaces variables are required.");
}

const s3Client = new S3Client({
    region,
    endpoint,
    forcePathStyle: false,
    credentials: {
        accessKeyId,
        secretAccessKey,
    },
});

export default s3Client;