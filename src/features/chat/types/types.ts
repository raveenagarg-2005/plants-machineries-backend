import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { IBaseFile } from "../../file/model/file.model";
import { RoomQueryType } from "../models/room.model";
import { RoomMemberRole } from "../models/roomMember.model";
import { MessageType } from "../models/roomMessage.model";

export interface IRoomMessageResponse {
  _id: string;
  roomId: string;
  messageType: MessageType;
  message: string;
  self: boolean;
  hasSeen: boolean;
  queryType: RoomQueryType;
  createdAt: Date;
}
export interface IChatMachinerySnapshot {
  _id: string;
  title: string;
  thumbnail: IBaseFile;
  modelNo: string;
  modelYear: string;
  condition: "new" | "used" | "refurbished";
  price?: number;
  location: string;
  listings: "premium" | "buy_now" | "auction";
  isInspected?: boolean;
  isVerifiedSellerItem: boolean;
}

export interface IRoomResponse {
  _id: MongoObjectId;
  roomId: MongoObjectId;
  roomMemberId: MongoObjectId;
  queryType: RoomQueryType;

  roomUniqueId: string;

  role: RoomMemberRole;
  queriedMachineryDetails: IChatMachinerySnapshot;

  roomDetails: {
    queryDetails: {
      phoneNumber: number;
      offerPrice?: number;
    };
    roomLastActive: Date;
    createdAt: Date;
  };

  // members
  roomMembers: Array<{
    _id: MongoObjectId;
    role: RoomMemberRole;
    lastSeenAt: Date;
    user: {
      _id: MongoObjectId;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    };
  }>;
  hasUnreadMessages: boolean;
  roomLastActiveAt: Date;
}


export interface IRoomUpdate {
  updateType: "room" | "message" | "read_reciepts",
  room?: IRoomResponse;
  message?: IRoomMessageResponse;
}