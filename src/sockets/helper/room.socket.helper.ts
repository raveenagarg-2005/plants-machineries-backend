import { AppSocket, GlobalAppSocket } from "../types/socket.types";
import { AuctionSocketEventType } from "../../features/auction/constants/auction.constant.events";
import { RoomChatSocketEventType } from "../../features/chat/constants/room.constant.events";

// export function emitEvent(
//   socket: AppSocket,
//   roomUniqueId: string | null,
//   eventName: RoomChatSocketEventType,
//   payload,
// ) {
//   const fixedAttribute = { event: eventName };

//   if (roomUniqueId) {
//     socket.to(roomUniqueId).emit(eventName, { ...fixedAttribute, ...payload });
//   } else {
//     socket.emit(eventName, { ...fixedAttribute, ...payload });
//   }
// }

/**
 * Standardized Response Helper
 */

export function emitSocketEvent<T = any>(
  socket: AppSocket | GlobalAppSocket,
  eventName: RoomChatSocketEventType | AuctionSocketEventType,
  options: {
    roomUniqueId?: string | string[] | null;
    payload?: T;
    message?: string;
    includeTimestamp?: boolean;
    includeMeta?: boolean;
  } = {},
) {
  const {
    roomUniqueId = null,
    payload = {} as T,
    message = "Success",
    includeTimestamp = true,
    includeMeta = true,
  } = options;

  // Build response structure
  const response: any = {
    event: eventName,
    message,
    // ...payload,
  };

  // Add timestamp if needed
  if (includeTimestamp && payload) {
    response.data = {
      ...payload,
      timestamp: Date.now(),
    };
    delete response[Object.keys(payload)[0]]; // Clean up duplicated payload
  }

  // Add meta if needed
  if (includeMeta) {
    response.meta = {
      serverTime: new Date().toISOString(),
    };
  }
  // Emit to room or individual socket
  if (roomUniqueId) {
    socket.to(roomUniqueId).emit(eventName, response);
  } else {
    socket.emit(eventName, response);
  }
}
