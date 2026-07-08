import { Schema, model, Types, Document } from "mongoose";

export interface IPlanDetails extends Document {
  planName: string;
  price: number;
  durationInDays: number;
  features: string[];
  createdBy: Types.ObjectId;
  isActive: boolean;
  isFree?: boolean;
  stripePriceId?: string; // Add Stripe Price ID
  stripeProductId?: string; // Add Stripe Price ID
  currency?: string; // Add Currency field
  maxListings?: number; // New optional field
}

const planDetailsSchema = new Schema<IPlanDetails>(
  {
    planName: { type: String, required: true },
    price: { type: Number, required: true },
    durationInDays: { type: Number, required: true },
    features: [{ type: String, required: true }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isActive: { type: Boolean, default: true },
    stripePriceId: { type: String }, // Store Stripe Price ID
    stripeProductId: { type: String }, // Store Stripe Product ID
    currency: { type: String, lowercase: true }, // Store Currency
    maxListings: { type: Number }, // Bonus feature (optional, for logic clarity)
    isFree: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const PlanDetailsModel = model<IPlanDetails>(
  "PlanDetails",
  planDetailsSchema
);
