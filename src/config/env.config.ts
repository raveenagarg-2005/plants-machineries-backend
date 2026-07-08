import { z } from "zod";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
export const productionEnvironments = ["staging", "production"];

const NODE_ENV = process.env.NODE_ENV || "development";
const IS_LOCAL = process.env.LOCAL_ENV === "true";
const IS_USING_NGROK = process.env.IS_USING_NGROK === "true";
// Only load .env files in local development
if (IS_LOCAL) {
    const envFile = `.env.${NODE_ENV}`;
    const envPath = path.resolve(process.cwd(), envFile);
    if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath });
        console.log(`✅ Loaded environment file: ${envFile}`);
    } else {
        dotenv.config();
        console.warn(`⚠️ ${envFile} not found, loaded default .env`);
    }
} else {
    // dotenv.config();
    console.log(`🌐 Running on Production - using environment variables from platform.`);
}

// Database URL selection logic
let MONGO_URL = process.env.MONGO_URL;
if (process.env.USE_PROD_DB === "true") {
    MONGO_URL = process.env.MONGODB_LIVE_URI;
    console.log(`🚀 Using PROD database URL override`);
} else if (process.env.USE_STAGE_DB === "true") {
    MONGO_URL = process.env.MONGODB_STAGE_URL;
    console.log(`🛠 Using STAGE database URL override`);
} else {
    console.log(`🟢 Using default MONGO_URL from ${IS_LOCAL ? NODE_ENV : 'Render/Production'} env`);
}

console.log('NODE_ENV:', NODE_ENV);
console.log('IS_LOCAL:', IS_LOCAL);
console.log('IS_USING_NGROK:', IS_USING_NGROK);


export const envSchema = z.object({
    //environment
    NODE_ENV: z.enum(["development", 'staging', "production"], {
        message: "NODE_ENV must be development | staging | production",
    }),

    // server
    PORT: z.coerce.number().int().positive().default(3000),
    SERVER_URL: z.string().url(),

    // databases
    MONGO_URL: z.string().url("MONGO_URL must be a valid MongoDB connection string"),
    MONGODB_LIVE_URI: NODE_ENV === "development"
        ? z.string().url("MONGODB_LIVE_URI is required in development")
        : z.string().url().optional(),
    MONGODB_STAGE_URL: NODE_ENV === "development"
        ? z.string().url("MONGODB_STAGE_URL is required in development")
        : z.string().url().optional(),
    // clients
    CLIENT_URL: z.string().url(),
    ADMIN_CLIENT_URL: z.string().url(),

    // cloudinary
    CLOUDINARY_CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),


    //storage 
    STORAGE_PROVIDER: z.enum(["s3"]).default("s3"),
    STORAGE_BUCKET_NAME: z.string().min(1),
    STORAGE_ACCESS_KEY_ID: z.string().min(1),
    STORAGE_SECRET_ACCESS_KEY: z.string().min(1),
    STORAGE_REGION: z.string().min(1),
    STORAGE_ENDPOINT: z.string().url().optional(),

    // auth
    ACCESS_TOKEN_SECRET: z.string().min(32),
    REFRESH_SECRET: z.string().min(32),
    ACCESS_EXPIRES_IN: z.string(), // e.g. "15m"
    REFRESH_EXPIRES_IN: z.string(), // e.g. "7d"

    // db credentials
    DB_USER: z.string().min(1),
    DB_USER_PASSWORD: z.string().min(1),

    // email
    EMAIL_USER: z.string().email(),
    EMAIL_PASS: z.string().min(1),
    EMAIL_NAME: z.string().min(1),

    // brevo
    BREVO_API_KEY: z.string().min(1),

    // stripe
    STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
    STRIPE_PUBLIC_KEY: z.string().startsWith("pk_"),
    STRIPE_SECRET_KEY: z.string().startsWith("sk_"),

    // mexxstate
    MEXXSTATE_EMAIL_API_KEY: z.string().min(1),

    // redis
    REDIS_HOST: z.string().min(1),
    REDIS_PORT: z.coerce.number().int().positive(),
    REDIS_PASSWORD: z.string().optional(),

    // firebase
    FIREBASE_CONFIG_BASE64: z.string().min(1),


    REFRESH_TOKEN_SECRET: z.string().optional(),

    IS_USING_NGROK: z
        .preprocess((val) => val === "true", z.boolean())
        .default(false),
});


const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    console.error("❌ Invalid environment variables:\n");
    parsed.error.issues.forEach((issue) => {
        console.error(`• ${issue.path.join('.')}: ${issue.message}`);
    });
    process.exit(1);
}

const parsedData = parsed.data;


if (!MONGO_URL) {
    console.error("❌ No Database is available aborting server startup :\n");


    process.exit(1);

}

console.log('✅ Environment configuration loaded successfully');
console.log('Database:', MONGO_URL?.substring(0, 20) + '...');


const ENV = {
    ...parsedData,
    MONGO_URL,
    IS_PROD: productionEnvironments.includes(process.env.NODE_ENV as string),


};

export { ENV };