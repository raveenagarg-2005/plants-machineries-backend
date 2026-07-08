import { ApiError } from "../../../../helper/error-handler/ApiError";
import { IBaseMachinery, Machinery } from "../../../machinery/models/machinery/machinery.model";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { validateObjectId, withMongoTransaction } from "../../../../utils/mongo.helper";
import { RoomModel, RoomQueryType } from "../../models/room.model";

import {
  IRoomMember,
  RoomMemberModel,
  RoomMemberRole,
} from "../../models/roomMember.model";
import { IRoomMessage, RoomMessageModel } from "../../models/roomMessage.model";
import {
  FilterQuery,
  PipelineStage,
} from "mongoose";
import { IRoomResponse } from "../../types/types";
import { emitSocketEvent } from "../../../../sockets/helper/room.socket.helper";
import { webSocketIO } from "../../../..";
import { paginationHelper } from "@/features/pagination/helpers/pagination.helper";
import { roomGenricService } from "./room.genric.service";
interface ICreateRoom {
  machineryId: MongoObjectId;
  senderUserId: MongoObjectId;
  // receiverUserId: MongoObjectId;
  senderRole: RoomMemberRole;
  receiverRole: RoomMemberRole;
  queryDetails: {
    queryType: RoomQueryType;
    message: string;
    phoneNumber: string;
    offerPrice?: number;
  };
}
export interface IGetRoomFilter {
  role: RoomMemberRole | "all";
  queryType: RoomQueryType | "all";
  fromDate?: Date;
  toDate?: Date;
}
interface IGetRoom {
  userId: MongoObjectId;
  queryFilter: IGetRoomFilter;
  limit: number;
  nextCursor?: string;
  includeTotal?: boolean;
}

interface IGetMessage {
  roomId: MongoObjectId;
  currentUserId: MongoObjectId;
  limit: number;
  nextCursor?: string;
}

interface ISendSocketEvent {
  roomId: MongoObjectId;
  myUserId: MongoObjectId;
  partnerUserId: MongoObjectId;
  messagePayload: IRoomMessage;
}

class RoomControllerServiceClass {
  private get currentDate() {
    return new Date();
  }

  async getAllRooms(options: IGetRoom) {
    const { queryFilter, userId, limit, nextCursor, includeTotal } = options;

    const { queryType, role, toDate, fromDate } = queryFilter;

    const cursorData = nextCursor
      ? paginationHelper.decodeCursor<{ lastRoomLastActiveAt: string; lastId: string }>(
        nextCursor as string,
      )
      : null;

    const matchStage: FilterQuery<IRoomMember> = {
      userId,
    };

    if (queryType !== "all") matchStage.queryType = queryType;
    if (role !== "all") matchStage.role = role;

    if (fromDate && toDate) {
      matchStage.createdAt = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate),
      };
    }

    const cursorMatch = cursorData
      ? {
        $or: [
          {
            roomLastActiveAt: {
              $lt: new Date(cursorData.lastRoomLastActiveAt),
            },
          },
          {
            roomLastActiveAt: new Date(cursorData.lastRoomLastActiveAt),
            _id: { $lt: validateObjectId(cursorData.lastId) },
          },
        ],
      }
      : {};

    const finalMatchStage = {
      ...matchStage,
      ...cursorMatch,
    };

    const pipeline: PipelineStage[] = [
      { $match: finalMatchStage },
      { $sort: { roomLastActiveAt: -1, _id: -1 } },
      { $limit: limit + 1 },
      {
        $project: {
          roomId: 1,
          queryType: 1,
          role: 1,
          queriedMachineryId: 1,
          lastSeenAt: 1,
          roomLastActiveAt: 1,
        },
      },
      {
        $lookup: {
          from: "machinery",
          localField: "queriedMachineryId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                title: 1,
                thumbnail: 1,
                modelNo: 1,
                modelYear: 1,
                condition: 1,
                price: 1,
                location: 1,
                listings: 1,
                isInspected: 1,
                isVerifiedSellerItem: 1,
                availability: 1
              },
            },
          ],
          as: "queriedMachineryDetails",
        },
      },
      {
        $unwind: "$queriedMachineryDetails",
      },
      {
        $lookup: {
          from: "rooms",
          localField: "roomId",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                roomId: 1,
                roomUniqueId: 1,
                queryDetails: 1,
                roomLastActive: 1,
                createdAt: 1,
              },
            },
          ],
          as: "roomDetails",
        },
      },
      {
        $unwind: "$roomDetails",
      },
      {
        $lookup: {
          from: "roommembers",
          localField: "roomId",
          foreignField: "roomId",
          pipeline: [
            {
              $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                pipeline: [
                  {
                    $project: {
                      firstName: 1,
                      lastName: 1,
                      email: 1,
                      phone: 1,
                    },
                  },
                ],
                as: "user",
              },
            },
            {
              $unwind: "$user",
            },
            {
              $project: {
                role: 1,
                user: 1,
              },
            },
          ],
          as: "roomMembers",
        },
      },
      {
        $addFields: {
          hasUnreadMessages: {
            $cond: {
              if: { $eq: ["$lastSeenAt", null] },
              then: true,
              else: { $lt: ["$lastSeenAt", "$roomLastActiveAt"] },
            },
          },
        },
      },

      {
        $project: {
          roomMemberId: "$_id",
          roomId: 1,
          queryType: 1,
          role: 1,
          queriedMachineryDetails: 1,
          roomUniqueId: "$roomDetails.roomUniqueId",
          roomMembers: 1,
          roomDetails: {
            queryDetails: 1,
            roomLastActive: 1,
            createdAt: 1,
          },
          hasUnreadMessages: 1,
          roomLastActiveAt: 1,
          lastSeenAt: 1,
        },
      },
    ];
    const { _id: _discarded, ...restMatchState } = matchStage;

    const [rooms, totalRooms, notification] = await Promise.all([
      RoomMemberModel.aggregate<IRoomResponse>(pipeline),
      includeTotal
        ? RoomMemberModel.countDocuments(restMatchState)
        : Promise.resolve(undefined),

      roomGenricService.getRoomNotifications({ userId }),
    ]);
    // Check if we got more than the requested limit
    const hasMore = rooms.length > limit;

    if (hasMore) {
      rooms.pop();
    }
    const lastItem = rooms[rooms.length - 1];

    const incomingCursor =
      hasMore && lastItem
        ? {
          lastId: String(lastItem._id),
          lastRoomLastActiveAt: lastItem.roomLastActiveAt,
        }
        : null;

    return {
      rooms,
      totalRooms,
      incomingCursor,
      hasMore,
      notification,
    };
  }

  async createRoom(options: ICreateRoom) {
    const {
      machineryId,
      queryDetails,
      senderUserId,
      senderRole,
      receiverRole,
    } = options;

    const currentDate = this.currentDate;

    const queryType = queryDetails.queryType;

    const [currentRoomMember, machinery] = await Promise.all([
      RoomMemberModel.findOne({
        userId: senderUserId,
        queriedMachineryId: machineryId,
        queryType,
      })
        .select("roomId")
        .lean(),

      Machinery.findOne({
        _id: machineryId,
        allowForListingStatus: "approved",
      })
        .select("_id seller")
        .lean<IBaseMachinery>(),
    ]);

    if (!machinery) {
      throw new ApiError(
        404,
        "no machinery found to initiate conversation for this intended seller.",
      );
    }

    if (currentRoomMember) {
      //returning early if room already exists for same machinery and query type between same user and seller,
      // instead of creating new one, to avoid confusion and message scattering in multiple rooms
      // for same machinery and query type
      const res = await roomGenricService.sendMessage({
        roomId: currentRoomMember.roomId,
        senderUserId,
        messagePayload: {
          ...queryDetails,
          messageType: "plain",
        },
      });
      return {
        ...res,
        partnerUserId: machinery.seller,
      };
    }
    const sellerId = machinery.seller;

    return await withMongoTransaction(async (session) => {
      // Room creation (dependency root)
      const [room] = await RoomModel.create(
        [
          {
            machineryId,
            queryDetails,
            queryType: queryType,
            roomLastActive: currentDate,
          },
        ],
        { session },
      );

      const [[message]] = await Promise.all([
        RoomMessageModel.create(
          [
            {
              roomId: room._id,
              message: queryDetails.message,
              senderUserId,
            },
          ],
          { session },
        ),

        RoomMemberModel.create(
          [
            {
              roomId: room._id,
              role: senderRole,
              userId: senderUserId,
              queriedMachineryId: machineryId,
              lastSeenAt: currentDate,
              roomLastActiveAt: currentDate,
              queryType: queryDetails.queryType,
            },
            {
              roomId: room._id,
              role: receiverRole,
              userId: sellerId,
              queriedMachineryId: machineryId,
              lastSeenAt: null,
              roomLastActiveAt: currentDate,
              queryType: queryDetails.queryType,
            },
          ],
          { session, ordered: true },
        ),
      ]);

      return {
        roomId: room._id,
        roomUniqueId: room.roomUniqueId,
        partnerUserId: sellerId,
        message: message.toObject() as unknown as IRoomMessage,
      };
    });
  }

  async getMessagesByRoomId(options: IGetMessage) {
    const { currentUserId, roomId, limit, nextCursor } = options;

    const { myRoomDetails: roomDetails } = await roomGenricService.getRoomContext({
      memberUserId: currentUserId,
      roomId,
    });
    if (!roomDetails) {
      throw new ApiError(404, "No room found ");
    }

    const roomMembers = roomDetails.roomMembers;

    const currentMember = roomMembers.find((m) =>
      m.user?._id?.equals(currentUserId),
    );

    const targetMember = roomMembers.find(
      (m) => !m.user?._id?.equals(currentUserId),
    );

    const currentLastSeenAt = currentMember?.lastSeenAt ?? new Date(0);
    const targetLastSeenAt = targetMember?.lastSeenAt ?? new Date(0);

    const matchStage: any = {
      roomId: validateObjectId(roomId),
    };

    const cursorId = nextCursor ? paginationHelper.decodeCursor<string>(nextCursor) : null;

    if (cursorId) {
      matchStage._id = {
        $lt: validateObjectId(cursorId),
      };
    }
    const messages = await RoomMessageModel.aggregate([
      { $match: matchStage },
      { $sort: { _id: -1 } },
      { $limit: limit + 1 },

      {
        $lookup: {
          from: "files",
          localField: "url",
          foreignField: "_id",
          as: "url"
        }
      },
      {
        $unwind: {
          path: "$url",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $addFields: {
          self: { $eq: ["$senderUserId", currentUserId] },
          hasSeen: {
            $cond: [
              { $eq: ["$senderUserId", currentUserId] },
              { $lte: ["$createdAt", targetLastSeenAt] },
              { $lte: ["$createdAt", currentLastSeenAt] },
            ],
          },
          queryType: { $literal: roomDetails.queryType },
        },
      },

      {
        $project: {
          roomId: 1,
          queryType: 1,
          senderUserId: 1,
          messageType: 1,
          message: 1,
          documentType: 1,
          url: 1,
          self: 1,
          hasSeen: 1,
          createdAt: 1,
        },
      },
    ]);

    const hasMore = messages.length > limit;
    if (hasMore) messages.pop();

    const lastItem = messages[messages.length - 1];

    return {
      messages,
      roomDetails,
      incomingCursor: hasMore && lastItem ? lastItem._id : null,
      hasMore,
    };
  }

  async sendSocketEventForRoomUpdate(options: ISendSocketEvent) {
    const { myUserId, partnerUserId, roomId, messagePayload } = options;

    const { myRoomDetails, partnerRoomDetails } =
      await roomGenricService.getRoomContext({
        roomId,
        memberUserId: myUserId,
      });

    const myNotificationChannel = `room:update:${myUserId}`;
    const partnerNotificationChannel = `room:update:${partnerUserId}`;
    const partnerGlobalNotificationChanel = `user:${partnerUserId}`;
    emitSocketEvent(webSocketIO, "room:user:you:send:messages", {
      message: "new room created externally",
      payload: {
        room: myRoomDetails,
        message: { ...messagePayload, self: true, hasSeen: null },
      },
      roomUniqueId: myNotificationChannel,
    });

    emitSocketEvent(webSocketIO, "room:partner:send:messages", {
      message: "new room created externally",
      payload: {
        room: partnerRoomDetails,
        message: { ...messagePayload, self: false, hasSeen: false },
      },
      roomUniqueId: partnerNotificationChannel,
    });

    emitSocketEvent(webSocketIO, "notification:alert", {
      message: "new message in this room.",
      payload: {
        from: partnerRoomDetails.roomMembers.find((m) =>
          m.user._id.equals(myUserId),
        ),
        payload: { ...messagePayload, self: false, hasSeen: false },
      },
      roomUniqueId: partnerGlobalNotificationChanel,
    });

    const notificationStats = await roomGenricService.getRoomNotifications({
      userId: partnerUserId,
    });
    emitSocketEvent(webSocketIO, "room:notification:sync", {
      message: "room notification synced ack.",
      payload: {
        notification: notificationStats,
      },
      includeTimestamp: true,
      roomUniqueId: partnerGlobalNotificationChanel,
    });
  }
}

export const roomControllerService = new RoomControllerServiceClass();

