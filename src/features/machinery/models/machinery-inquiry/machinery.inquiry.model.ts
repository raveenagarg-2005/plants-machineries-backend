import { Schema, Types, model } from "mongoose";

interface IMachineryInquirySchema {
  _id: Types.ObjectId;
  fullName: string;
  email: string;
  phoneNumber: string;
  country: string;
  mode_type: "premium-availability" | "make-offer";
  c?: number;
  message?: string;
  offerPrice?: number;
  status: "pending" | "accepted" | "rejected" | "countered";
  machinery_id: Schema.Types.ObjectId;

}

const MachineryInquirySchema = new Schema<IMachineryInquirySchema>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    country: { type: String, required: true },
    mode_type: {
      type: String,
      enum: ["premium-availability", "make-offer"],
      required: true,
    },
    offerPrice: {
      type: Number,
      required: function (this: IMachineryInquirySchema) {
        return this.mode_type === "make-offer";
      },
    },
    message: { type: String },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "countered"],
      default: "pending",
    },
    machinery_id: {
      type: Schema.Types.ObjectId,
      ref: "Machinery",
      required: true,
    },

  },
  { timestamps: true }
);

export const MachineryInquiryModel = model<IMachineryInquirySchema>(
  "MakeOfferAndAvailability",
  MachineryInquirySchema
);
