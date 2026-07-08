import admin from "firebase-admin";
import { ENV } from "./env.config";


const firebaseConfigJson = Buffer.from(
    ENV.FIREBASE_CONFIG_BASE64 || "",
    "base64"
).toString("utf8");
const serviceAccount = JSON.parse(firebaseConfigJson);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
});

export default admin;
