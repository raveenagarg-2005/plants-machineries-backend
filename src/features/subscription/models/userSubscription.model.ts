import { Schema, model, Types } from "mongoose";

export interface IUserSubscription {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  planId: Types.ObjectId;
  status: "pending" | "active" | "expired" | "cancelled";
  startDate: Date;
  endDate: Date;
  paymentId?: string;
}

const userSubscriptionSchema = new Schema<IUserSubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    planId: {
      type: Schema.Types.ObjectId,
      ref: "PlanDetails",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "active", "expired", "cancelled"],
      default: "pending",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      default: null
      // required: true
    }
  },
  { timestamps: true }
);

export const UserSubscriptionModel = model<IUserSubscription>(
  "UserSubscription",
  userSubscriptionSchema
);
