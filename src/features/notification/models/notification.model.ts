import { Schema, model, Types } from "mongoose";
import { NOTIFICATION_MODEL_ENUMS, NotificationModuleType } from "./notification.model.enum";





export interface INotification {
  _id?: Types.ObjectId;
  title: string;
  message: string;
  recipient: Types.ObjectId;
  sender?: Types.ObjectId;
  moduleType: NotificationModuleType;
  moduleRefId?: Types.ObjectId;
  notification_type?: NotificationModuleType;
  isRead: boolean;
  readAt?: Date;
  delivered: boolean;
  deliveredAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User" },

    moduleType: {
      type: String,
      enum: Object.values(NOTIFICATION_MODEL_ENUMS.MODULE_TYPE),
    },
    notification_type: {
      type: String,
      enum: Object.values(NOTIFICATION_MODEL_ENUMS.NOTIFICATION_TYPE),
      // required: true,
    },
    moduleRefId: {
      type: Schema.Types.ObjectId,
      refPath: "moduleType",
      required: true,
    },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    delivered: { type: Boolean, default: false },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1 });

export const NotificationModel = model<INotification>(
  "Notification",
  notificationSchema
);
