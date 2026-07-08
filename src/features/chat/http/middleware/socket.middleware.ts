import { AppSocket } from "../../../../sockets/types/socket.types";
import { RoomChatSocketEventType } from "../../constants/room.constant.events";
import { emitSocketEvent } from "../../../../sockets/helper/room.socket.helper";
type IHandler = (data: unknown) => void | Promise<void>;

interface ISocketMiddleWare {
  socket: AppSocket;
}

class SocketMiddlewareClass {
  private socket: AppSocket;

  constructor(options: ISocketMiddleWare) {
    this.socket = options.socket;
  }

  errorHandler =
    (event: RoomChatSocketEventType) =>
      (next: IHandler) =>
        async (data: unknown) => {
          try {
            await next(data);
          } catch (err: unknown) {
            let message = "Something went wrong";

            if (err instanceof Error) message = err.message;
            else if (typeof err === "string") message = err;
            else if (err && typeof err === "object" && "message" in err) {
              message = (err as { message?: string }).message ?? message;
            }
            console.error("[SOCKET EVENT FAILED]", {
              event,
              socketId: this.socket.id,
              userId: this.socket.data?.userDetails?._id ?? "anonymous",
              roomId: this.socket.data?.roomDetails?.roomUniqueId ?? null,
              error: message,
            });
            emitSocketEvent(this.socket, "server:error", { message });
          }
        };
  verifySessionMiddleware =
    (event: RoomChatSocketEventType) =>
      (next: IHandler) =>
        async (data: unknown) => {
          const userDetails = this.socket?.data?.userDetails;

          if (!userDetails?._id) {
            console.warn("[SOCKET AUTH FAILED]", {
              event,
              socketId: this.socket.id,
            });
            throw new Error(`Unauthorized access for event: ${event}`);
          }

          await next(data);
        };

  verifyRoomSessionMiddleware =
    (event: RoomChatSocketEventType) =>
      (next: IHandler) =>
        async (data: unknown) => {
          const roomDetails = this.socket?.data?.roomDetails;

          if (!roomDetails?.roomUniqueId) {
            console.warn("[SOCKET ROOM VALIDATION FAILED]", {
              event,
              socketId: this.socket.id,
              userId: this.socket.data?.userDetails?._id ?? null,
            });
            throw new Error(`Room not joined or invalid room for event: ${event}`);
          }

          await next(data);
        };
}

export { SocketMiddlewareClass };
