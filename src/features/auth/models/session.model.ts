// src/models/session.model.ts
import mongoose, { Schema } from "mongoose";

export interface ISession {
  userId: string;
  // refreshToken?: string;
  // oldRefreshToken?: string;
  deviceInfo: string;
  currentJti: string;

  createdAt: Date;
  expiresAt: Date;
  rotatedAt?: Date;
}

const sessionSchema = new Schema<ISession>({
  userId: { type: String, required: true },
  // refreshToken: { type: String, required: true },
  // oldRefreshToken: { type: String, default: null },
  deviceInfo: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  rotatedAt: { type: Date },
  expiresAt: { type: Date, required: true },


  currentJti: { type: String, required: true },

});

sessionSchema.index({ userId: 1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });


export const SessionModel = mongoose.model<ISession>("Session", sessionSchema);
