
import { Types } from "mongoose";
import { User } from "../../user/models/user/user.model";
import { notificationFcmService } from "./notification.fcm.service";
import { NotificationModel } from "../models/notification.model";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { NotificationModuleType } from "../models/notification.model.enum";
import { validateObjectId } from "@/utils/mongo.helper";

class NotificationService {
  createAndSendNotification = async (options: {
    title: string;
    message: string;
    image?: string;
    recipientId: MongoObjectId
    senderId?: Types.ObjectId;
    moduleType: NotificationModuleType;
    moduleRefId: Types.ObjectId;
    click_link?: string;
  }) => {
    const {
      title,
      message,
      recipientId,
      senderId,
      moduleType,
      moduleRefId,
      click_link = "",
      image = "",
    } = options ?? {};

    try {
      // Step 1: Create Notification Record
      const notification = await NotificationModel.create({
        title,
        message,
        recipient: recipientId,
        sender: senderId,
        moduleType,
        moduleRefId,
        notification_type: moduleType,
        isRead: false,
        delivered: false,
      });

      // Step 2: Fetch user with device tokens and notify settings
      const recipient = await User.findById(recipientId)
        .select("devices notify_setting role")
        .lean();

      if (!recipient) return notification;

      // Step 3: Send push notification using the updated service
      const response = await notificationFcmService.sendMulticastPushNotification({
        title,
        message,
        image,
        usersOrTokens: [recipient], // pass full user object
        moduleType,
        data: {
          notificationId: notification._id.toString(),
          moduleType,
          click_link: click_link,
        },
      });


      // Step 4: If all succeeded, mark as delivered
      const allSuccess = response?.successCount && response.failureCount === 0;

      if (allSuccess) {
        await NotificationModel.updateOne(
          { _id: notification._id },
          {
            $set: {
              delivered: true,
              deliveredAt: new Date(),
            }
          }
        );
      }

      return notification;
    } catch (error) {
      console.error("Failed to create/send notification:", error);
      // throw error;
    }
  };

  markAsRead = async (
    action: "multiple" | "single",
    userId: Types.ObjectId,
    notificationId?: Types.ObjectId
  ) => {
    if (action == "single") {

      return NotificationModel.updateOne(
        { _id: validateObjectId(notificationId), recipient: userId },
        {
          isRead: true,
          readAt: new Date(),
        }
      );
    }
    return NotificationModel.updateMany(
      { recipient: userId },
      {
        isRead: true,
        readAt: new Date(),
      }
    );
  };

  deleteNotification = async (
    action: "multiple" | "single",
    userId: Types.ObjectId,
    notificationId?: Types.ObjectId
  ) => {
    if (action == "single") {
      return NotificationModel.deleteOne({ _id: notificationId, recipient: userId });
    }
    return NotificationModel.deleteMany({ recipient: userId });
  };

  getUserNotifications = async (
    userId: Types.ObjectId,
    limit = 20,
    page = 1,
    requestOrigin?: any
  ) => {

    if (requestOrigin === "admin") {
      return await NotificationModel.paginate([
        {
          $match: { recipient: userId }
        }
      ], {
        page,
        perPage: limit,
        sort: { createdAt: -1 }
      })
    }


    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      NotificationModel.find({ recipient: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      NotificationModel.countDocuments({ recipient: userId }),
    ]);

    return {
      data: notifications,
      page,
      totalPages: Math.ceil(total / limit),
      total,
    };
  };

  createAndSendNotificationStatic = async (options: {
    title: string;
    message: string;
    recipientId?: Types.ObjectId;
    senderId?: Types.ObjectId;
    moduleType?: NotificationModuleType;
    moduleRefId?: Types.ObjectId;
  }) => {
    const {
      title,
      message,
      recipientId,
      moduleType,
    } = options

    try {
      const recipient = await User.findById(recipientId).select("devices");
      const tokens =
        recipient?.devices?.map((d) => d.fcmToken).filter(Boolean) || [];

      if (!tokens.length) return;

      const response = await notificationFcmService.sendMulticastPushNotification({
        title,
        message,
        usersOrTokens: tokens,
        data: {
          notificationId: "Static",
          moduleType: moduleType || "static",
        },
      });

      return response;
    } catch (error) {
      console.error("Failed to create/send static notification:", error);
      throw error;
    }
  };

}

export const notificationService = new NotificationService();
