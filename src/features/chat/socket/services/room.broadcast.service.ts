import { emitSocketEvent } from "../../../../sockets/helper/room.socket.helper";
import {
  AppSocket,
  GlobalAppSocket,
} from "../../../../sockets/types/socket.types";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { validateObjectId } from "../../../../utils/mongo.helper";
import { IRoom } from "../../models/room.model";
import { RoomMemberModel } from "../../models/roomMember.model";

class BroadcastServiceClass {
  private socket: AppSocket | GlobalAppSocket;

  constructor(socket: AppSocket | GlobalAppSocket) {
    this.socket = socket;
  }
  async broadcastMyPresenceInPlatform(
    userId: string | MongoObjectId,
    status: "online" | "offline" = "online",
  ) {
    const userIdObj = validateObjectId(userId, false);
    const { uniqueUserIds: myUserIds } = await this.getRoomActiveMembers(
      `user:${userIdObj}`,
    );

    if (myUserIds.length > 0) {
      console.log(
        "[SKIPPING] emitting user presence as user other device is active and available.",
      );
      return;
    }
    const rooms = await RoomMemberModel.find({ userId: userIdObj })
      .populate<{ roomId: IRoom }>("roomId", "roomUniqueId")
      .select("roomId");

    const roomUniqueIds = rooms.map((r) => r.roomId?.roomUniqueId);

    if (roomUniqueIds.length === 0) {
      console.log("No interaction found for the current user.");
      return;
    }

    emitSocketEvent(this.socket, "room:partner:presence:in:platform", {
      roomUniqueId: roomUniqueIds,
      message: `User ${userId} status changed to ${status} on the platform.`,
      payload: {
        isOnlineOnPlatform: status === "online",
        status,
      },
    });
  }
  private getRoomActiveMembers = async (roomUniqueId: string) => {
    const sockets = await this.socket.in(roomUniqueId).fetchSockets();
    const users = sockets.map((socket) => ({
      socketId: socket.id,
      userId: socket.data?.userDetails?._id,
    }));
    const uniqueUserIds = [
      ...new Set(
        sockets
          .map((s) => s.data?.userDetails?._id?.toString())
          .filter(Boolean),
      ),
    ];

    return {
      users,
      uniqueUserIds,
      isAnyDeviceActive: uniqueUserIds.length > 0,
      isRoomFull: uniqueUserIds.length === 2,
      activeUserDevices: users.length || 0,
    };
  };

  async updateRoomPresenceState({
    roomUniqueId,
    partnerUserId,
  }: {
    roomUniqueId: string;
    partnerUserId: MongoObjectId;
  }) {
    const { uniqueUserIds: partnerUniqueUserIds } =
      await this.getRoomActiveMembers(`user:${partnerUserId}`);

    const isOnline = partnerUniqueUserIds.length > 0;

    emitSocketEvent(this.socket, "room:partner:presence:in:platform", {
      roomUniqueId,
      message: `User ${partnerUserId} is now ${isOnline ? "online" : "offline"} on the platform.`,
      payload: {
        isOnlineOnPlatform: isOnline,
        status: isOnline ? "online" : "offline",
      },
    });

    const { uniqueUserIds: activeRoomMembers } =
      await this.getRoomActiveMembers(roomUniqueId);

    emitSocketEvent(this.socket, "room:user:status", {
      roomUniqueId,
      payload: {
        activeRoomMembers,
        hasAllUserJoined: activeRoomMembers.length == 2,
      },
    });
  }
}

export { BroadcastServiceClass };
