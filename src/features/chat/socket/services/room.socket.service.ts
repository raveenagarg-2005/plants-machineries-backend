import { emitSocketEvent } from "../../../../sockets/helper/room.socket.helper";
import { IChatHandler } from "../controller/room.socket.controller";
import {
  AppSocket,
  GlobalAppSocket,
} from "../../../../sockets/types/socket.types";
import { roomGenricService } from "../../http/services/room.genric.service";
import {
  validateObjectId,
  withMongoTransaction,
} from "../../../../utils/mongo.helper";
import {
  allSessionKeyVariable,
  RoomSessionVariableType,
} from "../../constants/room.constant.events";
import { IRoomMessage } from "../../models/roomMessage.model";
import { RoomMessageSchema } from "../../dto/room.dto";
import { IRoomResponse } from "../../types/types";
import { RoomMemberModel } from "../../models/roomMember.model";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { BroadcastServiceClass } from "./room.broadcast.service";

export class chatRoomServiceClass {
  private socket: AppSocket;
  private io: GlobalAppSocket;

  constructor(options: IChatHandler) {
    this.socket = options.socket;
    this.io = options.io;
  }

  private get userDetails() {
    const user = this.socket.data?.userDetails;

    if (!user) {
      console.warn(
        `Missing userDetails for socket ${this.socket.id}. Disconnecting.`,
      );
      this.socket.disconnect(true);
      throw new Error("Socket disconnected due to missing userDetails");
    }

    return user;
  }

  private get roomDetails(): IRoomResponse {
    return (
      this.socket.data.roomDetails ??
      (this.socket.data.roomDetails = {} as IRoomResponse)
    );
  }

  private get otherUser() {
    const currentUserId = this.userDetails._id;

    const otherUser = this.roomDetails?.roomMembers?.find(
      (m) => !m.user._id.equals(currentUserId),
    );

    return otherUser ?? null;
  }

  private get getRoomGlobalChannel() {
    const otherUser = this.otherUser;
    const myNotificationChannel = `room:update:${String(this.userDetails._id)}`;
    const partnerNotificationChannel = `room:update:${String(otherUser?.user._id)}`;

    return {
      myNotificationChannel,
      partnerNotificationChannel,
    };
  }
  private set roomDetails(value) {
    if (!this.socket.data) {
      this.socket.data = {} as any;
    }

    this.socket.data.roomDetails = value || {};
  }

  private getRoomActiveMembers = async (roomUniqueId: string) => {
    const sockets = await this.io.in(roomUniqueId).fetchSockets();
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

  private cleanSessionDetails = (
    keysToRemove: RoomSessionVariableType[] | null = null,
  ) => {
    const keys = keysToRemove ?? allSessionKeyVariable;

    keys.forEach((key) => {
      delete this.socket.data[key];
    });
  };

  private leaveRoomAndNotify = async (roomUniqueId: string) => {
    const { firstName } = this.userDetails ?? {};
    emitSocketEvent(this.socket, "room:you:left", {
      message: "You left the room.",
      includeTimestamp: true,
      payload: this.roomDetails,
    });

    const { partnerNotificationChannel } = this.getRoomGlobalChannel;
    emitSocketEvent(this.socket, "room:user:left", {
      message: `${firstName} has left the room`,
      roomUniqueId: partnerNotificationChannel,
    });
    this.socket.leave(roomUniqueId);

    if (this?.otherUser?.user._id) {
      const broadcastService = new BroadcastServiceClass(this.io);
      broadcastService.updateRoomPresenceState({
        roomUniqueId: roomUniqueId,
        partnerUserId: this?.otherUser?.user._id,
      });
    }
    this.cleanSessionDetails(["roomDetails"]);
  };

  private updateUserActivity = async ({
    roomId,
    roomMemberId,
  }: {
    roomId: MongoObjectId;
    roomMemberId: MongoObjectId;
  }) => {
    const { _id: userId } = this.socket?.data?.userDetails || {};
    if (!roomId || !userId)
      return console.warn("Cannot acknowledge room activity");

    const chatMember = await RoomMemberModel.findById(roomMemberId);
    const anyUnreadMessages = !!(
      chatMember?.roomLastActiveAt &&
      (!chatMember.lastSeenAt ||
        chatMember.lastSeenAt < chatMember.roomLastActiveAt)
    );

    if (anyUnreadMessages) {
      console.log(
        `Updating lastSeenAt for member ${roomMemberId} in room ${roomId} to mark messages as read.`,
      );
      await withMongoTransaction(async (session) => {
        await roomGenricService.updateRoomActivity("last_seen_activity", {
          roomId: roomId,
          targetUserId: userId,
          session,
        });
      });
    }
  };

  joinRoom = async ({
    roomUniqueId: newRoomUniqueId,
  }: {
    roomUniqueId: string;
  }) => {
    if (!newRoomUniqueId) throw new Error(`missing room unique id`);
    const { _id, ...restUserDetails } = this.userDetails;
    const broadcastService = new BroadcastServiceClass(this.io);

    if (this.socket.rooms.has(newRoomUniqueId)) {
      // await this.broadcastUserStatusInRoom(newRoomUniqueId, "online");
      if (this.otherUser?.user._id) {
        console.log("first")
        broadcastService.updateRoomPresenceState({
          roomUniqueId: this.roomDetails.roomUniqueId,
          partnerUserId: this.otherUser?.user._id,
        });
      }
      throw new Error(
        `You are already present in room with Id: ${newRoomUniqueId}`,
      );
    }

    const oldRoom = this.roomDetails ?? {};
    if (oldRoom?.roomUniqueId) {
      this.leaveRoomAndNotify(oldRoom.roomUniqueId);
    }

    const { myRoomDetails } = await roomGenricService.getRoomContext({
      roomUniqueId: newRoomUniqueId,
      memberUserId: _id!,
    });
    if (!myRoomDetails)
      throw new Error(
        "No room found for provided room id please make sure you are providing the correct one.",
      );

    this.roomDetails = myRoomDetails;
    this.socket.join(newRoomUniqueId);

    // Notify current user

    emitSocketEvent(this.socket, "room:you:joined", {
      message: `You have joined the room`,
      payload: myRoomDetails,
    });
    // await this.updateUserActivity();
    if (this.otherUser?.user._id) {
      console.log("second")

      broadcastService.updateRoomPresenceState({
        roomUniqueId: this.roomDetails.roomUniqueId,
        partnerUserId: this.otherUser?.user._id,
      });
    }
    console.info(
      `User ${restUserDetails?.firstName} joined room: ${newRoomUniqueId}`,
    );
  };

  syncNotificationCount = async (
    userId?: MongoObjectId,
    notificationChanel?: string,
  ) => {
    const { myNotificationChannel } = this.getRoomGlobalChannel;
    const notificationChannel = notificationChanel
      ? notificationChanel
      : myNotificationChannel;

    const notificationStats = await roomGenricService.getRoomNotifications({
      userId: userId ? userId : this.userDetails._id,
    });
    emitSocketEvent(this.io, "room:notification:sync", {
      message: "room notification synced ack.",
      payload: {
        notification: notificationStats,
      },
      includeTimestamp: true,
      roomUniqueId: notificationChannel,
    });
  };

  markMessageAsRead = async () => {
    // const { roomId, roomUniqueId, roomMemberId } = this.roomDetails;
    // const { firstName, _id: userId } = this.socket?.data?.userDetails || {};
    // if (!roomId || !userId)
    //   return console.warn(
    //     "Cannot acknowledge message: missing roomId or userId",
    //   );
    // const chatMember = await RoomMemberModel.findById(roomMemberId);
    // const anyUnreadMessages = !!(
    //   chatMember?.roomLastActiveAt &&
    //   (!chatMember.lastSeenAt ||
    //     chatMember.lastSeenAt < chatMember.roomLastActiveAt)
    // );
    // if (anyUnreadMessages) {
    //   console.log(
    //     `Updating lastSeenAt for member ${roomMemberId} in room ${roomId} to mark messages as read.`,
    //   );
    //   await withMongoTransaction(async (session) => {
    //     await roomService.updateRoomActivity("last_seen_activity", {
    //       roomId: roomId,
    //       targetUserId: userId,
    //       session,
    //     });
    //   });
    // }
    // const otherUser = this.otherUser;
    // const notificationChannel = `room:update:${String(otherUser?.user._id)}`;
    // emitSocketEvent(this.socket, "room:user:has-read-message", {
    //   message: `${firstName} read the message.`,
    //   roomUniqueId: notificationChannel,
    //   payload: { roomId, roomUniqueId },
    //   includeTimestamp: true,
    // });
    // emitSocketEvent(this.socket, "room:user:read-message:ack", {
    //   message: "Read receipt acknowledged.",
    //   includeTimestamp: true,
    // });
    // emitEvent(this.socket, roomUniqueId, "user:ack-read", payload);
  };

  roomUserIReadMessages = async () => {
    const { roomId, roomUniqueId, roomMemberId } = this.roomDetails || {};
    const { firstName, _id: userId } = this.userDetails || {};
    if (!roomId || !userId)
      return console.warn(
        "Cannot acknowledge message: missing roomId or userId",
      );

    await this.updateUserActivity({
      roomId,
      roomMemberId: validateObjectId(roomMemberId),
    });

    const { myNotificationChannel, partnerNotificationChannel } =
      this.getRoomGlobalChannel;

    //send to my all devices
    emitSocketEvent(this.io, "room:user:you:read:messages", {
      message: `you read all your messages.`,
      roomUniqueId: myNotificationChannel,
      payload: { roomId, roomUniqueId },
      includeTimestamp: true,
    });

    //send to partner all devices
    emitSocketEvent(this.io, "room:partner:read:messages", {
      message: `${firstName} read the message.`,
      roomUniqueId: partnerNotificationChannel,
      payload: { roomId, roomUniqueId },
      includeTimestamp: true,
    });

    await this.syncNotificationCount(userId, myNotificationChannel);
  };

  roomUserISendMessages = async (payload: IRoomMessage) => {
    const parsed = RoomMessageSchema.safeParse(payload);

    if (!parsed.success) {
      throw parsed.error;
    }
    console.time("listenForMessages");
    const { roomId } = this.roomDetails;
    const { _id: senderId } = this.socket.data.userDetails;

    const messageData = parsed.data;

    // const otherUser = roomMembers.find((m) => !m.user._id.equals(senderId))!;

    const { message } = await roomGenricService.sendMessage({
      roomId,
      senderUserId: senderId,
      messagePayload: messageData,
    });

    //broad cast to all my devices
    const { myNotificationChannel, partnerNotificationChannel } =
      this.getRoomGlobalChannel;
    emitSocketEvent(this.io, "room:user:you:send:messages", {
      message: "you have send messages.",
      payload: {
        room: {
          ...this.roomDetails,
          hasUnreadMessages: false,
          roomLastActiveAt: message.createdAt,
        },
        message: { ...message, self: true, hasSeen: null },
      },
      roomUniqueId: myNotificationChannel,
      includeTimestamp: true,
    });
    emitSocketEvent(this.io, "room:partner:send:messages", {
      message: "room partner have send messages for you.",
      payload: {
        room: { ...this.roomDetails, roomLastActiveAt: message.createdAt },
        message: { ...message, self: false, hasSeen: null },
      },
      roomUniqueId: partnerNotificationChannel,
      includeTimestamp: true,
    });

    const globalNotificationChannel = `user:${String(this.otherUser?.user._id)}`;
    const roomActive = await this.getRoomActiveMembers(
      this.roomDetails.roomUniqueId,
    );
    const partnerId = this.otherUser?.user._id;

    const partnerDevicesInRoom = roomActive.users.filter((u) =>
      u.userId.equals(partnerId),
    );

    if (partnerDevicesInRoom.length === 0) {
      emitSocketEvent(this.io, "notification:alert", {
        message: "You have new notification",
        payload: {
          from: this.roomDetails.roomMembers.find((m) =>
            m.user._id.equals(senderId),
          ),
          payload: message,
        },
        includeTimestamp: true,
        roomUniqueId: globalNotificationChannel,
      });
    }
    //will later optimize this sol.
    const otherUser = this.otherUser?.user;
    if (otherUser) {
      this.syncNotificationCount(otherUser._id, partnerNotificationChannel);
    }

    console.timeEnd("listenForMessages");
  };
  startTyping = async () => {
    const { firstName } = this.userDetails;
    const { partnerNotificationChannel } = this.getRoomGlobalChannel;
    emitSocketEvent(this.socket, "room:user:is-typing", {
      message: `${firstName} is typing the message for you`,
      roomUniqueId: partnerNotificationChannel,
      includeTimestamp: true,
    });
    // emitEvent(this.socket, roomUniqueId, "user:ack-typing", payload);
  };

  leaveRoom = async () => {
    const { roomUniqueId } = this.roomDetails!;
    await this.syncNotificationCount();
    await this.leaveRoomAndNotify(roomUniqueId);
    console.info(
      `User ${this.userDetails?.firstName} left the room: ${roomUniqueId}`,
    );
  };

  subscribeToRoomUpdate = async () => {
    const { _id: userId } = this.userDetails;

    const notificationChannel = `room:update:${userId}`;
    await this.socket.join(notificationChannel);
    emitSocketEvent(this.socket, "room:update:subscribe:ack", {
      message: `${userId} subscribe to room updates -- > ${notificationChannel}`,
    });
  };

  unsubscribeToRoomUpdate = async () => {
    const { _id: userId } = this.userDetails;
    const { roomUniqueId } = this.roomDetails; // current room unique ID

    // if (roomUniqueId && this.socket.rooms.has(roomUniqueId)) {
    //   // Leave the chat room
    //   // this.socket.leave(roomUniqueId);

    //   console.log(`[debug] User ${userId} left room ${roomUniqueId}`);
    // }

    // Also leave the user-specific notification channel
    const notificationChannel = `room:update:${userId}`;
    if (this.socket.rooms.has(notificationChannel)) {
      this.socket.leave(notificationChannel);
      console.log(
        `[debug] User ${userId} unsubscribed from ${notificationChannel}`,
      );
    }

    // Clean up session details
    // this.cleanSessionDetails(["roomDetails"]);

    // Send ack only to the current socket
    emitSocketEvent(this.socket, "room:update:unsubscribe:ack", {
      message: `${userId} unsubscribed from room updates for room ${roomUniqueId}`,
    });
  };

  disconnect = async () => {
    // const { userDetails, roomDetails } = this.socket.data;
    const user = this.userDetails;
    const roomDetails = this.roomDetails;
    if (!user) {
      console.log("Socket disconnected before auth initialization.");
      return;
    }
    const { firstName } = user;

    if (!roomDetails?.roomUniqueId) {
      console.log(
        `${firstName || "Unknown"} disconnected — user exited without joining any room.`,
      );
      this.cleanSessionDetails(null);
      return;
    }

    if (this.otherUser) {
      const broadcastService = new BroadcastServiceClass(this.io);
      broadcastService.updateRoomPresenceState({ roomUniqueId: roomDetails.roomUniqueId, partnerUserId: this.otherUser?.user._id })
    }
    // emitSocketEvent(this.socket, "room:user:left", {
    //   message: `${firstName} has left the room.`,
    // });

    // emitEvent(this.socket, roomUniqueId, "room:left", payload);
    this.cleanSessionDetails(null);

    console.log(`${firstName} disconnected — cleared room/session details.`);
  };
}
