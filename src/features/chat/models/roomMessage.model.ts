import mongoose, { Model, Schema, Types } from "mongoose";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { IBaseFile } from "../../file/model/file.model";
import { fileHelper } from "../../file/helper/file.helper";
import { IFileRefStatics } from "../../file/interfaces/file.interface";

export const MessageTypes = {
  PLAIN: "plain",
  ATTACHMENT: "attachment",
} as const;

export type MessageType = (typeof MessageTypes)[keyof typeof MessageTypes];

export interface IRoomMessage {
  roomId: Types.ObjectId;
  senderUserId: Types.ObjectId;
  messageType: MessageType;
  documentType?: string;
  url?: MongoObjectId;
  message?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPopulatedRoomMessage extends Omit<IRoomMessage, "url"> {
  url: IBaseFile
}

const roomMessagesSchema = new mongoose.Schema<IRoomMessage>(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    senderUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    messageType: {
      type: String,
      enum: Object.values(MessageTypes),
      default: MessageTypes.PLAIN,
      required: true,
    },
    documentType: {
      type: String,
    },
    url: {
      type: Schema.Types.ObjectId,
      ref: "File",
      required: function (this: any) {
        return this.messageType === MessageTypes.ATTACHMENT;
      },
    },
    message: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

roomMessagesSchema.index({ roomId: 1, _id: -1 });
roomMessagesSchema.index({ senderUserId: 1, roomId: 1 });


roomMessagesSchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["url"]
});

interface IRoomMessageStatic
  extends Model<IRoomMessage>,
  IFileRefStatics<IRoomMessage> {
}

export const RoomMessageModel = mongoose.model<IRoomMessage, IRoomMessageStatic>(
  "RoomMessage",
  roomMessagesSchema,
);
