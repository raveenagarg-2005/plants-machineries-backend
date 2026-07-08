import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { templates } from "../constant/email.template";
import fs from 'fs/promises';
import transporter from "../../../config/mailer";
import { emailLogo } from "../../../utils/emailLogo";
import { notificationService } from "./notification.service";
import { NotificationModuleType } from "../models/notification.model.enum";
import { User } from "@/features/user/models/user/user.model";

type EmailPayloadMap = {
    [K in keyof typeof templates]: {
        type: K;
        destination: string;
        subject?: string;
        replacements: Partial<(typeof templates)[K]['replacement']>;
    };
};
type EmailPayload = EmailPayloadMap[keyof EmailPayloadMap];

interface IInAppPayload {
    title: string;
    message: string;
    image?: string;
    recipientId: MongoObjectId
    senderId?: MongoObjectId
    moduleType: NotificationModuleType;
    moduleRefId: MongoObjectId
    click_link?: string;
}


type NotificationPayload = {
    email?: EmailPayload;
    inApp?: IInAppPayload;
};
type NotificationType = "email" | "in-app"

class NotifyHubService {

    private async sendInApp(payload: IInAppPayload) {
        console.log("in app notification send sucessfully.")
        notificationService.createAndSendNotification(payload)
    }

    private async sendEmail<T extends keyof typeof templates>(type: T, payload: EmailPayload) {
        if (!process.env.EMAIL_SERVICE_ACTIVE || process.env.EMAIL_SERVICE_ACTIVE == "false") {
            console.log("[SKIPPING] sending email as email service is manually off.")
            return;
        }
        const { destination, replacements } = payload ?? {}
        const templatePath = templates[type]['path'];
        const prevReplacement = templates[type]['replacement'];
        const subjectOverride = payload?.subject
        let htmlDoc = await fs.readFile(templatePath, 'utf-8');

        const updatedReplacement = { ...prevReplacement, ...replacements, ...emailLogo };

        (Object.keys(updatedReplacement) as Array<keyof typeof updatedReplacement>)
            .forEach((key) => {
                const regex = new RegExp(`{{${String(key)}}}`, 'g');
                htmlDoc = htmlDoc.replace(regex, String(updatedReplacement[key]));
            });
        try {

            await transporter.sendMail({
                to: destination,
                subject: subjectOverride ?? templates[type]['subject'],
                html: htmlDoc,
            });
            console.log(`✅ Email sent to ${destination}`);
            return { success: true };
        } catch (error: any) {
            // console.log(htmlDoc)
            console.error("❌ Email sending failed:", error.response?.body || error.message);
            return { error: true, message: error.message };
        }
    }


    async notify(types: NotificationType[], payload: NotificationPayload) {
        const tasks: Promise<any>[] = [];

        for (const type of types) {
            if (type === "email" && payload.email) {
                tasks.push(this.sendEmail(payload?.email?.type, payload.email));
            }
            if (type === "in-app" && payload.inApp) {
                tasks.push(this.sendInApp(payload.inApp));
            }
        }

        await Promise.all(tasks);
    }

    async notifyAllAdmins(
        options: Omit<IInAppPayload, "recipientId">
    ) {
        if (!options) {
            throw new Error("notifyAllAdmins options are required");
        }

        const {
            title,
            message,
            moduleRefId,
            senderId,
            moduleType,
            image,
            click_link,
        } = options ?? {};

        try {
            const admins = await User.find({ role: "admin" })
                .select("_id")
                .lean();

            if (!admins.length) return;

            await Promise.allSettled(
                admins.map((admin) =>
                    this.notify(["in-app"], {
                        inApp: {
                            title,
                            message,
                            recipientId: admin._id,
                            senderId,
                            moduleType,
                            moduleRefId,
                            image,
                            click_link,
                        },
                    })
                )
            );
        } catch (error) {
            console.error("Error in notifyAllAdmins:", error);
        }
    }


}


export const notifyHubService = new NotifyHubService();

