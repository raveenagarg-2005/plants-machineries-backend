import { IPopulatedMachinery } from "../../../machinery/models/machinery/machinery.model";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import {
  validateObjectId,
  withMongoTransaction,
} from "../../../../utils/mongo.helper";
import { RoomModel, RoomQueryType } from "../../models/room.model";
import { RoomMemberModel } from "../../models/roomMember.model";
import { IRoomMessage, RoomMessageModel } from "../../models/roomMessage.model";
import { AnyBulkWriteOperation, ClientSession } from "mongoose";
import { IRoomResponse } from "../../types/types";
import { FileModel } from "../../../file/model/file.model";

interface ISendMessage {
  roomId: MongoObjectId;
  senderUserId: MongoObjectId;
  messagePayload: Omit<IRoomMessage, "roomId" | "createdAt" | "senderUserId">;
}

type IGetRoomDetails =
  | {
    roomId: MongoObjectId;
    roomUniqueId?: never;
    memberUserId: MongoObjectId;
  }
  | {
    roomUniqueId: string;
    roomId?: never;
    memberUserId: MongoObjectId;
  };

interface IUpdateUserPresence {
  roomId: MongoObjectId;
  targetUserId?: MongoObjectId;
  session: ClientSession;
}

class RoomGenricServiceClass {
  private get currentDate() {
    return new Date();
  }
  async sendMessage(options: ISendMessage) {
    const { roomId, senderUserId, messagePayload } = options || {};

    const room = await RoomModel.findById(roomId).select("_id roomUniqueId");

    if (!room) {
      throw new Error("No room found to send message");
    }

    return await withMongoTransaction(async (session) => {
      // 1️⃣ Create the message
      // const [message] = await RoomMessageModel.create(
      //   [
      //     {
      //       roomId,
      //       ...messagePayload,
      //       senderUserId,
      //     },
      //   ],
      //   { session },
      // );

      let [message] = await RoomMessageModel.insertWithFileSync({
        insertPayload: [
          {
            roomId,
            ...messagePayload,
            senderUserId,
          },
        ],
        session,
        uploadedBy: senderUserId
      })


      if (message?.url) {
        const file = await FileModel.findById(message.url)
          .session(session)
          .lean();
        message = {
          ...message,
          url: file as any,
        };
      }
      // await message.populate({
      //   path: "url",
      // });
      // 2️⃣ Update room / members activity
      await this.updateRoomActivity("send_message_activity", {
        roomId,
        targetUserId: senderUserId,
        session,
      });
      // 3️⃣ Return message with room details
      return {
        roomId,
        roomUniqueId: room.roomUniqueId,
        message: message as IRoomMessage, // The created message object
      };
    });
  }

  async getRoomContext(options: IGetRoomDetails) {
    const { roomUniqueId, memberUserId, roomId } = options;
    const roomQuery: any = {};
    if (roomId) {
      roomQuery._id = validateObjectId(roomId);
    } else if (roomUniqueId) {
      roomQuery.roomUniqueId = roomUniqueId;
    } else {
      throw new Error("roomId or roomUniqueId is required");
    }
    // 1. Fetch the room and queried machinery
    const room = await RoomModel
      .findOne(roomQuery)
      .populate<{ machineryId: IPopulatedMachinery }>({
        path: "machineryId",
        select:
          `_id title availability thumbnail modelNo
           modelYear condition price location listings
            isInspected isVerifiedSellerItem`,
        populate: {
          path: "thumbnail",
        },
      })
      .select(
        `_id roomUniqueId queryType queryDetails 
        roomLastActive createdAt machineryId`,
      )
      .lean();

    if (!room) {
      console.log("Room not found");
      throw new Error("room not found");
    }

    const members = await RoomMemberModel.find({ roomId: room._id })
      .populate({
        path: "userId",
        select: "_id firstName lastName email phone",
      })
      .select("_id role userId lastSeenAt roomLastActiveAt")
      .lean();

    if (members.length !== 2) {
      throw new Error("Invalid room: expected exactly 2 members");
    }
    const currentMember = members.find((m) =>
      m.userId?._id?.equals(memberUserId),
    );

    if (!currentMember) {
      throw new Error("request aborted: you are not a member of this room");
    }

    const partnerMember = members.find(
      (m) => !m.userId?._id?.equals(memberUserId),
    );

    const baseRoomData = {
      roomId: room._id,
      roomUniqueId: room.roomUniqueId,
      queryType: room.queryType as RoomQueryType,
      queriedMachineryDetails: {
        _id: (room.machineryId as any)?._id,
        title: room.machineryId?.title,
        thumbnail: room.machineryId?.thumbnail,
        modelNo: room.machineryId?.modelNo,
        modelYear: room.machineryId?.modelYear,
        condition: room.machineryId?.condition,
        price: room.machineryId?.price,
        location: room.machineryId?.location,
        listings: room.machineryId?.listings,
        isInspected: room.machineryId?.isInspected,
        isVerifiedSellerItem: room.machineryId?.isVerifiedSellerItem,
        availability: room.machineryId?.availability,
      },
      roomDetails: {
        queryDetails: room.queryDetails,
        roomLastActive: room.roomLastActive,
        createdAt: room.createdAt,
      },
      roomMembers: members.map((m) => ({
        _id: m._id,
        role: m.role,
        lastSeenAt: m.lastSeenAt,
        user: {
          _id: (m.userId as any)._id,
          firstName: (m.userId as any).firstName,
          lastName: (m.userId as any).lastName,
          email: (m.userId as any).email,
          phone: (m.userId as any).phone,
        },
      })),
    };
    const buildRoomResponse = (member: any): IRoomResponse => {
      const hasUnreadMessages =
        !member.lastSeenAt ||
        (member.roomLastActiveAt &&
          member.lastSeenAt < member.roomLastActiveAt);

      return {
        _id: member._id,
        roomMemberId: member._id,
        ...baseRoomData,
        role: member.role,
        hasUnreadMessages,
        roomLastActiveAt: member.roomLastActiveAt,
      };
    };
    return {
      myRoomDetails: buildRoomResponse(currentMember),
      partnerRoomDetails: buildRoomResponse(partnerMember),
    };
  }

  async updateRoomActivity(
    type: "send_message_activity" | "last_seen_activity",
    options: IUpdateUserPresence,
  ) {
    const now = this.currentDate;
    const { roomId, targetUserId, session } = options ?? {};

    if (type === "send_message_activity") {
      // Send message → update room and all members
      const memberOps: AnyBulkWriteOperation[] = [
        {
          updateMany: {
            filter: { roomId },
            update: { $set: { roomLastActiveAt: now } },
          },
        },
      ];

      if (targetUserId) {
        memberOps.push({
          updateOne: {
            filter: { roomId, userId: targetUserId },
            update: { $set: { lastSeenAt: now } },
          },
        });
      }

      await Promise.all([
        RoomModel.updateOne(
          { _id: roomId },
          { $set: { roomLastActive: now } },
          { session },
        ),
        RoomMemberModel.bulkWrite(memberOps, { session }),
      ]);
    }

    if (type === "last_seen_activity" && targetUserId) {
      // Only update current member's lastSeenAt
      await RoomMemberModel.updateOne(
        { roomId, userId: targetUserId },
        { $set: { lastSeenAt: now } },
        { session },
      );
    }
  }

  async getRoomNotifications({ userId }: { userId: MongoObjectId }) {
    const unreadCounts = await RoomMemberModel.aggregate([
      {
        $match: {
          userId,
          role: { $in: ["buyer", "seller"] },
          $or: [
            { lastSeenAt: { $exists: false } },
            { $expr: { $lt: ["$lastSeenAt", "$roomLastActiveAt"] } },
          ],
        },
      },
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
        },
      },
    ]);

    const countsMap = {
      buyer: 0,
      seller: 0,
      ...unreadCounts.reduce<Record<string, number>>((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
    };

    const totalUnread = countsMap.buyer + countsMap.seller;

    return {
      ...countsMap,
      totalUnread,
    };
  }
}

export const roomGenricService = new RoomGenricServiceClass();
