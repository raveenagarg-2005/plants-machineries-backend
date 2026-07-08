import { randomUUID } from "crypto";
import mongoose, { Types } from "mongoose";

export const RoomQueryTypes = {
  MAKE_OFFER: "make_offer",
  DEALER_INQUIRY: "dealer_inquiry",
  AVAILABILITY_ENQUIRY: "availability_enquiry",
} as const;

export type RoomQueryType =
  (typeof RoomQueryTypes)[keyof typeof RoomQueryTypes];
export interface IRoom {
  _id?: Types.ObjectId;
  roomUniqueId: string;
  machineryId: Types.ObjectId;
  queryType: RoomQueryType;
  queryDetails: {
    phoneNumber: number;
    offerPrice?: number;
  };
  roomLastActive: Date;
  createdAt: Date;
}

const roomSchema = new mongoose.Schema<IRoom>(
  {
    roomUniqueId: {
      type: String,
      unique: true,
      default: () => randomUUID(),
    },
    machineryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Machinery",
      required: true,
    },
    queryType: {
      type: String,
      enum: Object.values(RoomQueryTypes),
      required: true,
    },
    queryDetails: {
      offerPrice: {
        type: Number,
      },
      phoneNumber: {
        type: Number,
        required: true,
      },
    },
    roomLastActive: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

roomSchema.index({ machineryId: 1, queryType: 1 });

roomSchema.index({ roomLastActive: -1 });

export const RoomModel = mongoose.model<IRoom>("Room", roomSchema);
