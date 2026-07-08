// models/Subscribe.ts
import { Schema, model } from "mongoose";
import { NEWSLETTER_SUBSCRIBER_MODEL_ENUMS, NewsLetterSource } from "./newsletterSubscriber.enum";

export interface INewsletterSubscriber {
  email: string;
  source: NewsLetterSource
}

const subscribeSchema = new Schema<INewsletterSubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    source: {
      type: String,
      enum: Object.keys(NEWSLETTER_SUBSCRIBER_MODEL_ENUMS.SOURCE),
      default: NEWSLETTER_SUBSCRIBER_MODEL_ENUMS.SOURCE.PUBLIC,
    },
  },
  { timestamps: true }
);

export const NewsletterSubscriberModel = model<INewsletterSubscriber>(
  "NewsletterSubscriber",
  subscribeSchema
);