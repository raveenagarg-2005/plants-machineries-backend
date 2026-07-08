import { Request, Response } from "express";
import { Types } from "mongoose";
import { notificationService } from "../services/notification.service";
import { validateObjectId } from "../../../utils/mongo.helper";


class NotificationController {
    async sendNotification(req: Request, res: Response) {
        const {
            title,
            message,
            recipientId,
            senderId,
            moduleType,
            moduleRefId,
            click_link,
        } = req.body;

        const notification = await notificationService.createAndSendNotification({
            title,
            message,
            recipientId: new Types.ObjectId(recipientId),
            senderId: senderId ? new Types.ObjectId(senderId) : undefined,
            moduleType,
            moduleRefId: new Types.ObjectId(moduleRefId),
            click_link,
        });

        return res.sendApiResponse({
            data: notification,
        })

    }

    async sendStaticNotification(
        req: Request,
        res: Response,
    ) {
        const { title, message, recipientId, senderId, moduleType, moduleRefId } =
            req.body;

        const response = await notificationService.createAndSendNotificationStatic({
            title,
            message,
            recipientId: recipientId ? new Types.ObjectId(recipientId) : undefined,
            senderId: senderId ? new Types.ObjectId(senderId) : undefined,
            moduleType,
            moduleRefId: moduleRefId ? new Types.ObjectId(moduleRefId) : undefined,
        });

        return res.sendApiResponse({
            data: response,
        })

    }

    async markNotificationAsRead(
        req: Request,
        res: Response,
    ) {
        const { action, notificationId } = req.body;

        const userId = req.user?.id; // assuming you're attaching user to req via middleware

        const result = await notificationService.markAsRead(
            action,
            new Types.ObjectId(userId),
            notificationId ? notificationId : undefined
        );
        return res.sendApiResponse({
            data: result,
        })


    }

    async deleteNotification(req: Request, res: Response) {
        const { action } = req.body;
        const notificationId = validateObjectId(req.body.notificationId, false);
        const userId = req.user?._id;

        const result = await notificationService.deleteNotification(
            action,
            userId,
            notificationId
        );
        return res.sendApiResponse({
            data: result,
        })

    }

    async getNotifications(req: Request, res: Response) {
        const userId = req.user?._id;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const notifications = await notificationService.getUserNotifications(
            userId,
            limit,
            page,
            req.sessionOptions.requestOrigin
        );
        return res.sendApiResponse({
            data: notifications,
            raw: true
        })

    }
}

export const notificationController = new NotificationController();
