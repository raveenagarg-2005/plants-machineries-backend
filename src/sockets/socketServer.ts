import { Server as SocketServer } from "socket.io";
import http from "http";
import { validateObjectId } from "../utils/mongo.helper";
import {
  AppSocket,
  GlobalAppSocket,
  RequestOrigin,
} from "./types/socket.types";
import { verifyToken } from "../features/auth/helpers/auth.token.helper";
import { initializeChatConnection } from "../features/chat/socket/initializeChatConnection";
import { emitSocketEvent } from "./helper/room.socket.helper";
import { BroadcastServiceClass } from "../features/chat/socket/services/room.broadcast.service";

const allowedOrigin = ["user", "admin", "public"];

export function startSocketEngine(server: http.Server) {
  const io = new SocketServer<GlobalAppSocket>(server, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: "/ws",
    transports: ["websocket", "polling"],
  });

  console.log("📡 Socket.IO server started on /ws");
  io.use(async (socket: AppSocket, next) => {
    try {
      const requestOrigin = socket.handshake.query
        ?.requestOrigin as RequestOrigin;

      if (requestOrigin === "public") {
        console.log("Public socket connected. Skipping user setup.");
        return;
      }
      if (!allowedOrigin.includes(requestOrigin)) {
        return next(new Error("Invalid request origin"));
      }
      console.log(`🔍 Connection attempt: ${socket.id} (${requestOrigin})`);

      const token = socket.handshake.auth?.token;

      if (!token) {
        socket.sessionOptions = {
          userId: null,
          requestOrigin: "public",
          token: null,
        } as any;

        return next();
      }

      const session = verifyToken(token, "access");

      if (!session.valid) {
        return next(new Error("Unauthenticated"));
      }

      socket.sessionOptions = {
        userId: validateObjectId(session.payload.sub),
        requestOrigin,
        token,
      };
      if (session.payload.sub) {
        const broadcastService = new BroadcastServiceClass(socket);
        await broadcastService.broadcastMyPresenceInPlatform(
          session.payload.sub,
          "online",
        );
      }
      next();
    } catch (err) {
      next(err as Error);
    }
  });

  io.on("connection", (socket: AppSocket) => {
    // console.log(
    //   `✅ Connected: ${socket.sessionOptions?.userId} (${socket.id})`,
    // );
    emitSocketEvent(socket, "server:ready", {
      message:
        "Public real-time channel connected. You will now receive live auction updates.",
      includeTimestamp: true,
    });

    socket.on("error", (error) => {
      console.error(
        `⚠️ Socket error: ${socket.sessionOptions?.userId} (${socket.id}) - ${error.message}`,
      );
    });

    socket.on("connect_error", (error) => {
      console.error(
        `🔌 Connection error: ${socket.sessionOptions?.userId} (${socket.id}) - ${error.message}`,
      );
    });

    socket.on("disconnect", (reason) => {
      console.log(
        `❌ Disconnected: ${socket.sessionOptions?.userId} (${socket.id}) - ${reason}`,
      );
    });

    socket.on("disconnecting", async (reason) => {
      console.log(
        `⏳ Disconnecting: ${socket.sessionOptions?.userId} (${socket.id}) - ${reason}`,
      );
      if (socket.sessionOptions?.userId) {
        const broadcastService = new BroadcastServiceClass(socket);
        await broadcastService.broadcastMyPresenceInPlatform(
          socket.sessionOptions?.userId,
          "offline",
        );
      }
    });
  });

  initializeChatConnection(io);
  return io;
}
