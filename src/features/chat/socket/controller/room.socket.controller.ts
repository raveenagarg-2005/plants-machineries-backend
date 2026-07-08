import { chatRoomServiceClass } from "../services/room.socket.service";
import { AppSocket, GlobalAppSocket } from "../../../../sockets/types/socket.types";
import { SocketMiddlewareClass } from "../../http/middleware/socket.middleware";
import { RoomChatSocketEventType, SocketSubEvents } from "../../constants/room.constant.events";
export interface IChatHandler {
  //io is entire server
  io: GlobalAppSocket;
  //socket is per user instance
  socket: AppSocket;
  //it is temp map for <socketId,token> to dismissed redundant connection
  connectedUsers: Map<string, string>;
}

function createChatController(options: IChatHandler) {
  const { socket } = options;
  const chatRoomService = new chatRoomServiceClass(options);

  const socketMiddleware = new SocketMiddlewareClass({ socket });

  const chatSocketEvents = {
    [SocketSubEvents.ROOM_START_CHAT]: {
      handler: chatRoomService.joinRoom,
      middleware: [socketMiddleware.errorHandler],
    },

    [SocketSubEvents.I_READ_MESSAGE]: {
      handler: chatRoomService.markMessageAsRead,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
        socketMiddleware.verifyRoomSessionMiddleware,
      ],
    },

    [SocketSubEvents.ROOM_LEAVE_NOW]: {
      handler: chatRoomService.leaveRoom,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
        socketMiddleware.verifyRoomSessionMiddleware,
      ],
    },

    [SocketSubEvents.I_AM_TYPING]: {
      handler: chatRoomService.startTyping,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
        socketMiddleware.verifyRoomSessionMiddleware,
      ],
    },

    // [SocketSubEvents.ROOM_NOTIFICATION_REQUEST]: {
    //   handler: chatRoomService.syncNotificationCount,
    //   middleware: [
    //     socketMiddleware.errorHandler,
    //     socketMiddleware.verifySessionMiddleware,
    //   ],
    // },
    [SocketSubEvents.ROOM_UPDATE_SUBSCRIPTION]: {
      handler: chatRoomService.subscribeToRoomUpdate,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
      ],
    },
    [SocketSubEvents.ROOM_USER_I_READ_MESSAGES]: {
      handler: chatRoomService.roomUserIReadMessages,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
      ],
    },

    [SocketSubEvents.ROOM_USER_I_SEND_MESSAGES]: {
      handler: chatRoomService.roomUserISendMessages,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
      ],
    },
    [SocketSubEvents.ROOM_UPDATE_UNSUBSCRIPTION]: {
      handler: chatRoomService.unsubscribeToRoomUpdate,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
      ],
    },

    [SocketSubEvents.DISCONNECT]: {
      handler: chatRoomService.disconnect,
      middleware: [
        socketMiddleware.errorHandler,
        socketMiddleware.verifySessionMiddleware,
      ],
    },
  };

  const controller: Record<string, (data: unknown) => Promise<void>> = {};

  Object.entries(chatSocketEvents).forEach(([event, config]) => {
    const { handler, middleware = [] } = config;

    const baseHandler = async (data: any) => {
      await handler(data);
    };

    const wrappedHandler = middleware.reduceRight(
      (next, mw) => mw(event as RoomChatSocketEventType)(next),
      baseHandler,
    );

    controller[event] = wrappedHandler;
  });

  return controller;
}

export function registerChatHandler(options: IChatHandler) {
  const { socket } = options;
  const controller = createChatController(options);

  Object.entries(controller).forEach(([event, handler]) => {
    socket.on(event, handler);
  });
}
