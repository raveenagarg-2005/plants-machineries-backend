import { Server as SocketIOServer } from "socket.io";

export interface EmitToRoomParams {
  io: SocketIOServer;
  room: string;
  event: string;
  data: unknown;
}

export const emitToRoom = (
  io: SocketIOServer,
  room: string,
  event: string,
  data: unknown
): void => {
  io.to(room).emit(event, data);
};
