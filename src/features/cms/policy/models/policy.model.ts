import mongoose, { Document, Model, Schema } from "mongoose";

// Step 1: Define the TypeScript interface
export interface IPrivacyPolicy extends Document {
  title: string;
  type:
  | "privacyPolicy"
  | "termsConditions"
  | "refundPolicy"
  | "bookingCancellationPolicy";
  body: string;
  isActive: boolean;
}

// Step 2: Create the schema with typing
const PrivacyPolicySchema: Schema<IPrivacyPolicy> = new Schema(
  {
    type: {
      type: String,
      enum: [
        "privacyPolicy",
        "termsConditions",
        "refundPolicy",
        "bookingCancellationPolicy",
      ],
      required: true,
      unique: true,
    },
    body: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Step 3: Create the model with typing
export const PolicyModel: Model<IPrivacyPolicy> = mongoose.model<IPrivacyPolicy>(
  "PrivacyPolicy",
  PrivacyPolicySchema
);

