import mongoose from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { RoomQueryType, RoomQueryTypes } from "./room.model";

export const RoomMemberRoles = {
  BUYER: "buyer",
  SELLER: "seller",
  ADMIN: "admin",
} as const;

export type RoomMemberRole =
  (typeof RoomMemberRoles)[keyof typeof RoomMemberRoles];

export interface IRoomMember {
  _id?: MongoObjectId;
  roomId: MongoObjectId;
  userId: MongoObjectId;
  role: RoomMemberRole;
  queryType: RoomQueryType;
  queriedMachineryId: MongoObjectId;
  lastSeenAt: Date;
  roomLastActiveAt: Date;
}

//main parent entity
const roomMemberSchema = new mongoose.Schema<IRoomMember>(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: Object.values(RoomMemberRoles),
      required: true,
    },
    queryType: {
      type: String,
      enum: Object.values(RoomQueryTypes),
      required: true,
    },
    queriedMachineryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Machinery",
      required: false,
    },
    lastSeenAt: {
      type: Date,
      default: null,
    },
    roomLastActiveAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

roomMemberSchema.index(
  { roomId: 1, userId: 1, queryType: 1, queriedMachineryId: 1 },
  { unique: true },
);
roomMemberSchema.index({ userId: 1, roomLastActiveAt: 1 });

export const RoomMemberModel = mongoose.model<IRoomMember>(
  "RoomMember",
  roomMemberSchema,
);
