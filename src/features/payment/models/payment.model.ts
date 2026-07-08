// Payment.ts
import { Schema, model, Types } from "mongoose";
import { PAYMENT_MODEL_ENUMS, PaymentPurposeType, PaymentStatusType } from "./payment.enum.model";

export interface IPayment {
  _id: Types.ObjectId,
  userId: Types.ObjectId;
  subscriptionId: Types.ObjectId;
  stripePaymentIntentId: string;
  stripeSubscriptionId?: string;
  amount: number;
  currency: string;
  stripeInvoiceId: string;
  status: PaymentStatusType
  paymentMethod: string;
  paymentPurpose: PaymentPurposeType

}

const paymentSchema = new Schema<IPayment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stripePaymentIntentId: { type: String, required: true },
    stripeInvoiceId: { type: String },
    stripeSubscriptionId: { type: String },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(PAYMENT_MODEL_ENUMS.STATUS),
      required: true,
    },
    paymentMethod: { type: String },
    paymentPurpose: {
      type: String,
      enum: Object.values(PAYMENT_MODEL_ENUMS.PAYMENT_PURPOSE),
    },
  },
  { timestamps: true }
);

export const PaymentModel = model<IPayment>("Payment", paymentSchema);
