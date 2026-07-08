// models/Deposit.ts
import { Document, model, Schema, Types } from "mongoose";

interface IDeposit extends Document {
  userId: Schema.Types.ObjectId;
  auctionId?: Schema.Types.ObjectId;
  method?: "card" | "paypal" | "bank_transfer";
  amount?: number;
  status?: "pending" | "confirmed" | "verified" | "rejected" | "refunded";
  proof?: string;
  description?: string;
  stripePaymentIntentId?: string;
  paypalOrderId?: string;
  refundRequested?: boolean;
  refundedAt?: Date;
  shipping?: Schema.Types.Mixed;
  billing?: Schema.Types.Mixed;
}

const DepositSchema = new Schema<IDeposit>(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true },
    auctionId: {
      type: Types.ObjectId,
      ref: "Auction",
    },
    method: {
      type: String,
      enum: ["card", "paypal", "bank_transfer"],
      required: true,
    },

    amount: { type: Number, required: true, default: 1350 },

    status: {
      type: String,
      enum: ["pending", "confirmed", "verified", "rejected", "refunded"],
      default: "pending",
    },

    proof: { type: String }, // file path for bank transfers

    description: { type: String }, // file path for bank transfers

    stripePaymentIntentId: { type: String },

    paypalOrderId: { type: String },

    shipping: { type: Schema.Types.Mixed },

    billing: { type: Schema.Types.Mixed },

    refundRequested: { type: Boolean, default: false },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

export const DepositModel = model<IDeposit>("Deposit", DepositSchema);
