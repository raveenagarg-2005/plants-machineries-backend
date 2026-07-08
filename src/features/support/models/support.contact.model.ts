import { Schema, model } from "mongoose";

interface IContactSupport {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
}

const contactSupportSchema = new Schema<IContactSupport>(
  {
    firstName: { type: String, required: true, trim: true, lowercase: true },
    lastName: { type: String, required: true, trim: true, minlength: 2, lowercase: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number"],
    },
    message: { type: String, required: true, minlength: 10, maxlength: 500 },
  },
  {
    timestamps: true,
  }
);

export const ContactSupportModel = model<IContactSupport>("ContactUs", contactSupportSchema);
