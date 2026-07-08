import { IPopulatedUser, IUser, User } from "../../user/models/user/user.model";
import { AppSocket, AppSocketData } from "../../../sockets/types/socket.types";
// import { registerChatHandler } from "./chat/register";
import { DefaultEventsMap } from "socket.io";
import { Server } from "socket.io";
import { emitSocketEvent } from "../../../sockets/helper/room.socket.helper";
import { registerChatHandler } from "./controller/room.socket.controller";
import { IBaseFile } from "../../file/model/file.model";
//this will be remove when we use redis, for used when client does not call disconnect
//it is optional if client follow the rule disconnect the chanel property for making everthing work as expected
//imposed this setup of map for safety  on server.

export const connectedUsers = new Map<string, string>();

export function initializeChatConnection(
  io: Server<
    DefaultEventsMap,
    DefaultEventsMap,
    DefaultEventsMap,
    AppSocketData
  >,
) {
  io.on("connection", async (socket: AppSocket) => {
    try {
      const { requestOrigin, userId } = socket.sessionOptions || {};

      if (!userId || requestOrigin === "public" || requestOrigin === "admin") {
        console.info(
          `Chat socket initialization skipped | origin: ${requestOrigin} | userId: ${userId ?? "N/A"} | reason: unsupported origin or missing user`,
        );
        return;
      }

      const user = await User.findById(userId)
        .populate("profile_img")
        .select("firstName profile_img lastName role")
        .lean<IPopulatedUser>();
      if (!user) {
        throw Error("User not available unauthorized.");
      }
      const { firstName, profile_img: profilePicture, lastName, role } = user;

      console.info(
        `Chat service connection established | origin: ${requestOrigin} | userId: ${userId}`,
      );
      socket.data.userDetails = {
        _id: user._id,
        firstName,
        lastName,
        profilePicture: user?.profile_img?.path,
        role,
      };
      //acknowledge client connection is ready you can start service.
      const notificationChanel = `user:${String(userId)}`;
      socket.join(notificationChanel);

      emitSocketEvent(socket, "room:server:ready", {
        message: `hi ${firstName} lets go you are in room server now. please call chat:init service.`,
        includeTimestamp: true,
      });

      emitSocketEvent(socket, "notification:alert", {
        message: `You have successfully register for notification on this channel ${notificationChanel}`,
        includeTimestamp: true,
      });
      //intialize chat service
      registerChatHandler({ io, socket, connectedUsers });
    } catch (err) {
      console.log(err);

      emitSocketEvent(socket, "server:error", {
        includeTimestamp: true,
      });
    }
  });
}
