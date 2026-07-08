import { Socket, Server } from "socket.io";
import { DefaultEventsMap } from "socket.io/dist/typed-events";
import { MongoObjectId } from "../../types/mongo/mongo.type";
import { RoomMemberRole } from "../../features/chat/models/roomMember.model";
import { IRoomResponse } from "../../features/chat/types/types";
/** socket.data typing */

export type RequestOrigin = "user" | "admin" | "public"
export interface ISocketUserDetails {
  _id: MongoObjectId;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  role: RoomMemberRole;
}

export interface AppSocketData {
  userDetails: ISocketUserDetails;
  roomDetails: IRoomResponse;
}

/** custom socket extensions */
export interface SocketSessionOptions {
  userId: MongoObjectId;
  requestOrigin: RequestOrigin;
  token: string;
}

/** FINAL typed socket */
export type AppSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  AppSocketData
> & {
  sessionOptions?: SocketSessionOptions;
};

export type GlobalAppSocket = Server<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  AppSocketData
>;
