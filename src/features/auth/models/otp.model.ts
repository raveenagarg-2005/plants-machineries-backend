import { model, Schema } from "mongoose";

interface SignupPayload {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  [key: string]: any;
}
interface IOtp {
  email: string;
  otp: string;
  expireAt: Date;
  payload?: SignupPayload;
  type?: "signup" | "login" | "forgot_password";
  createdAt: Date;
  updatedAt: Date;
}

const OtpSchema: Schema = new Schema<IOtp>({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ["signup", "login", "forgot_password"],
    default: "signup",
  },
  otp: { type: String, required: true },
  expireAt: { type: Date, required: true, index: { expires: "10m" } },
  payload: {
    type: Schema.Types.Mixed,
  },
},
  {
    timestamps: true,
  });

export const OtpModel = model<IOtp>("Otp", OtpSchema);
