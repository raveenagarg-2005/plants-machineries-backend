import admin from "@/config/firebase";
import { User } from "@/features/user/models/user/user.model";
import { getNotifySettingKey } from "@/utils/helper";

class NotificationFcmService {
  /**
 * Send a push notification to a single FCM token.

  async sendSinglePushNotification(options: {
    title: string;
    message: string;
    userToken: string; // Single FCM token
    data?: Record<string, string>;
  }) {
    const {
      title,
      message,
      userToken,
      data = {},
    } = options ?? {}

    if (!userToken) return;


    const payload: admin.messaging.Message = {
      notification: {
        title,
        body: message,
      },
      data,
      token: userToken,
    };

    try {
      const response = await admin.messaging().send(payload);
      console.log("Single push notification sent:", response);
      return response;
    } catch (error) {
      console.error("Error sending single push notification:", error);
      throw error;
    }
  };
 */

  /**
 * Sends push notifications to multiple users/devices.
 */
  async sendMulticastPushNotification(options: {
    title: string;
    message: string;
    image?: string;
    usersOrTokens: Array<
      | string
      | {
        devices: { fcmToken: string }[];
        _id?: any;
        notify_setting?: any;
        role?: string;
      }
      | { fcmToken: string; _id?: any }
    >;
    data?: Record<string, string>;
    moduleType?: string;
  }) {

    const {
      title,
      message,
      image,
      usersOrTokens,
      data = {},
      moduleType,
    } = options ?? {}

    const notifyKey = moduleType ? getNotifySettingKey(moduleType) : null;
    const directTokens: string[] = [];
    const userIds: string[] = [];

    for (const entry of usersOrTokens) {
      if (typeof entry === "string") {
        directTokens.push(entry);
      } else if ("devices" in entry && entry._id) {
        userIds.push(entry._id.toString());
      } else if ("fcmToken" in entry) {
        directTokens.push(entry.fcmToken);
      }
    }

    let tokensFromUsers: string[] = [];

    if (userIds.length > 0) {
      const users = await User.find(
        { _id: { $in: userIds } },
        "devices notify_setting role"
      ).lean();

      const filteredUsers = users.filter((user) => {
        if (!notifyKey) return true;
        if (user.role === "admin") return true;

        const setting = user.notify_setting || {};
        return (setting as Record<string, any>)[notifyKey] === true;
      });
      tokensFromUsers = filteredUsers.flatMap((user) =>
        (user.devices || []).map((d) => d.fcmToken).filter(Boolean)
      );
    }
    console.log({ data })
    const uniqueTokens = [...new Set([...directTokens, ...tokensFromUsers])];

    if (!uniqueTokens.length) {
      console.warn("🔇 No valid FCM tokens found. Skipping push notification.");
      return {
        successCount: 0,
        failureCount: 0,
        invalidTokens: [],
        message: "No valid FCM tokens found.",
      };
    }

    const BATCH_SIZE = 500;
    const allResponses: admin.messaging.SendResponse[] = [];
    const invalidTokens: string[] = [];

    for (let i = 0; i < uniqueTokens.length; i += BATCH_SIZE) {
      const batchTokens = uniqueTokens.slice(i, i + BATCH_SIZE);

      const payload: admin.messaging.MulticastMessage = {
        notification: {
          title,
          body: message,
        },
        tokens: batchTokens,
        data,
        webpush: {
          fcmOptions: {
            link: data?.click_link || "",
          },
          notification: {
            title,
            icon: "https://client-plant-and-machinery.web.app/assets/logo--LIsnkil.png",
            image:
              image ??
              "https://client-plant-and-machinery.web.app/assets/logo--LIsnkil.png",
          },
        },
        apns: {
          payload: {
            aps: {
              sound: "default",
              badge: 0,
            },
          },
        },
      };

      try {
        const response = await admin.messaging().sendEachForMulticast(payload);
        allResponses.push(...response.responses);

        response.responses.forEach((res, idx) => {
          if (!res.success) {
            console.warn(
              `⚠️ Token failed [${batchTokens[idx]}]:`,
              res.error?.message
            );
          }

          if (res.error?.code === "messaging/registration-token-not-registered") {
            invalidTokens.push(batchTokens[idx]);
          }
        });
      } catch (err) {
        console.error("❌ FCM batch error:", err);
      }
    }

    // Optional: Clean invalid tokens
    if (invalidTokens.length) {
      console.warn("🧹 Removing invalid FCM tokens:", invalidTokens);
      await User.updateMany(
        {},
        { $pull: { devices: { fcmToken: { $in: invalidTokens } } } }
      );
    }

    const successCount = allResponses.filter((r) => r.success).length;
    const failureCount = allResponses.length - successCount;

    return {
      successCount,
      failureCount,
      invalidTokens,
    };
  };

  /**
 * Admin sends push notifications to multiple users on all their devices.


  async sendAdminPushToUsers(options: {
    title: string;
    message: string;
    image?: string;
    userIds: string[]; // Admin provides user IDs
    data?: Record<string, string>;
    moduleType?: string;
  }) {
    const {
      title,
      message,
      image,
      userIds,
      data = {},
      moduleType,
    } = options ?? {}

    try {
      const notifyKey = moduleType ? getNotifySettingKey(moduleType) : null;

      // Step 1: Fetch users with device tokens and (optionally) preference check
      const users = await User.find(
        {
          _id: { $in: userIds },
          ...(notifyKey && { [`notify_setting.${notifyKey}`]: true }),
        },
        "devices"
      ).lean();

      // Step 2: Collect unique FCM tokens
      const allTokens = users.flatMap((user) =>
        (user.devices || []).map((d) => d.fcmToken).filter(Boolean)
      );

      const uniqueTokens = [...new Set(allTokens)];

      if (!uniqueTokens.length) return;

      // Step 3: Batch tokens and send notifications
      const batchSize = 500;
      const allResponses: admin.messaging.SendResponse[] = [];
      const invalidTokens: string[] = [];

      for (let i = 0; i < uniqueTokens.length; i += batchSize) {
        const batch = uniqueTokens.slice(i, i + batchSize);

        const payload: admin.messaging.MulticastMessage = {
          notification: {
            title,
            body: message,
          },
          tokens: batch,
          data,
          webpush: {
            notification: {
              icon: "https://www.gstatic.com/mobilesdk/240501_mobilesdk/firebase_28dp.png",
              image: image ?? "https://yourcdn.com/blogs/plant-thumbnail.jpg",
            },
          },
          apns: {
            payload: {
              aps: {
                sound: "default",
                badge: 0,
              },
            },
          },
        };

        const response = await admin.messaging().sendEachForMulticast(payload);
        allResponses.push(...response.responses);

        // Collect invalid tokens from this batch
        const batchInvalidTokens = response.responses
          .map((res, idx) =>
            res.error?.code === "messaging/registration-token-not-registered"
              ? batch[idx]
              : null
          )
          .filter(Boolean) as string[];

        invalidTokens.push(...batchInvalidTokens);
      }

      // Step 4: Clean up all invalid FCM tokens
      if (invalidTokens.length) {
        console.warn("Cleaning invalid FCM tokens:", invalidTokens);

        await User.updateMany(
          {},
          {
            $pull: {
              devices: {
                fcmToken: { $in: invalidTokens },
              },
            },
          }
        );
      }

      return {
        successCount: allResponses.filter((r) => r.success).length,
        failureCount: allResponses.filter((r) => !r.success).length,
        invalidTokens,
      };
    } catch (error) {
      console.error("Error sending admin push notifications:", error);
      throw error;
    }
  };
   */
}

export const notificationFcmService = new NotificationFcmService();








