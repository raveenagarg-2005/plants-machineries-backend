import { Schema, model } from "mongoose";

interface IFaq {
  selection_name: string | "listings" | "auctions";
  question_type: string | "buyer" | "seller";
  question: string;
  answer: string;
}

const faqSchema = new Schema<IFaq>(
  {
    selection_name: {
      type: String,
      enum: ["listings", "auctions"],
      required: true,
    },
    question_type: { type: String, enum: ["buyer", "seller"], required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { timestamps: true }
);

export const FaqModel = model<IFaq>("Faq", faqSchema);
