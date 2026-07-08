import { Schema, model, Types } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { Model } from "mongoose";
import { fileHelper } from "@/features/file/helper/file.helper";
import { IFileRefStatics } from "@/features/file/interfaces/file.interface";

interface IInvoice {
  invoiceNumber: string,
  date: Date;
  due_date: Date;
  buyer: Types.ObjectId;
  seller: Types.ObjectId;
  paymentId: MongoObjectId
  machinery: {
    title: string;
    _id: Types.ObjectId;
  };
  winningBid: number;
  buyersFee: number;
  totalAmount: number;
  payment_mode: "online" | "manual";
  payment_proof: Types.ObjectId;
  paymentStatus: "pending" | "paid" | "failed" | "under_verification";
  reason?: string; // Only required when paymentStatus is 'failed'
  deliveryDetails?: {
    address: string;
    status: "pending" | "shipped" | "delivered";
  };
  bid: Types.ObjectId;
  auction: Types.ObjectId;
  attempt: number, // 1 = highest bidder, 2 = second highest, etc.
  status: "active" | "cancelled",
  cancelReason: string,
}

const invoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    date: { type: Date, default: Date.now },
    due_date: {
      type: Date,
      default: () => new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    }, // 10 days from now
    buyer: { type: Schema.Types.ObjectId, ref: "User", required: true },
    seller: { type: Schema.Types.ObjectId, ref: "User", required: true },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      required: false
    },
    machinery: {
      type: Schema.Types.ObjectId,
      ref: "Machinery",
      required: true,
    },
    winningBid: { type: Number, required: true },
    buyersFee: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "under_verification"],
      default: "pending",
    },
    reason: {
      type: String,
      required: function (this: IInvoice) {
        return this.paymentStatus === "failed";
      },
    },
    payment_mode: {
      type: String,
      enum: ["online", "manual"],
      default: "manual",
    },
    payment_proof: {
      type: Schema.ObjectId,
      ref: "File",

    },
    deliveryDetails: {
      address: { type: String },
      status: {
        type: String,
        enum: ["pending", "shipped", "delivered"],
        default: "pending",
      },
    },
    bid: {
      type: Schema.Types.ObjectId,
      ref: "Bid",
      required: true
    },
    auction: {
      type: Schema.Types.ObjectId,
      ref: "AuctionDetails",
      required: true,
      // comment out beacuse create multiple invoice for single auction
      // unique: true,
    },
    attempt: { type: Number, default: 1 }, // 1 = highest bidder, 2 = second highest, etc.
    status: {
      type: String,
      enum: ["active", "cancelled"],
      default: "active",
    },
    cancelReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Industry-standard unique rule: auction + attempt
invoiceSchema.index({ auction: 1, attempt: 1 }, { unique: true });



invoiceSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["payment_proof"]
});

interface IInvoiceModel
  extends Model<IInvoice>,
  IFileRefStatics<IInvoice> {
}
export const InvoiceModel = model<IInvoice, IInvoiceModel>("Invoice", invoiceSchema);
