export const SocketSubEvents = {
  // These are actions the USER is doing so client inform the server.
  ROOM_START_CHAT: "room:user:initialization",
  ROOM_LEAVE_NOW: "room:user:left",

  ROOM_UPDATE_SUBSCRIPTION: "room:update:subscribe",
  ROOM_UPDATE_UNSUBSCRIPTION: "room:update:unsubscribe",

  SEND_NEW_MESSAGE: "room:chat:send-message",
  I_AM_TYPING: "room:user:typing-start",
  I_READ_MESSAGE: "room:user:read-message",

  DISCONNECT: "disconnect",
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------

  ROOM_USER_I_READ_MESSAGES: "room:user:i:read:messages",

  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------

  ROOM_USER_I_SEND_MESSAGES: "room:user:i:send:messages",
} as const;

export const SocketPubEvents = {
  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------

  ROOM_USER_YOU_READ_MESSAGES: "room:user:you:read:messages",
  ROOM_PARTNER_READ_MESSAGES: "room:partner:read:messages",
  //-----------------------------------------------------------

  //-----------------------------------------------------------
  //-----------------------------------------------------------
  //-----------------------------------------------------------

  ROOM_USER_YOU_SEND_MESSAGES: "room:user:you:send:messages",
  ROOM_PARTNER_SEND_MESSAGES: "room:partner:send:messages",
  //-----------------------------------------------------------
  // These are things the SERVER tells the client

  ROOM_USER_STATUS_UPDATE: "room:user:status",

  ROOM_NOTIFICATION_SYNC: "room:notification:sync",

  ROOM_UPDATED: "room:updated",

  ROOM_MESSAGE_UPDATED: "room:message_updated",

  OTHER_USER_LEFT_ROOM: "room:user:left",
  // OTHER_USER_ONLINE: "room:user:is-online",
  OTHER_USER_TYPING: "room:user:is-typing",
  OTHER_USER_READ_MSG: "room:user:has-read-message",

  YOU_JOINED_ROOM: "room:you:joined",
  YOU_LEFT_ROOM: "room:you:left",

  YOU_READ_MESSAGE: "room:user:read-message:ack",

  MESSAGE_WAS_STORED: "room:chat:message-saved-ack",
  NEW_MESSAGE_RECEIVED: "room:chat:incoming-message",

  NOTIFICATION_ALERT: "notification:alert",

  USER_ONLINE_STATUS: "user:online-status",

  ROOM_UPDATE_SUBSCRIPTION_ACK: "room:update:subscribe:ack",
  ROOM_UPDATE_UNSUBSCRIPTION_ACK: "room:update:unsubscribe:ack",
  ROOM_PARTNER_PRESENCE_IN_PLATFORM: "room:partner:presence:in:platform",

  ROOM_SERVER_READY: "room:server:ready",

  SERVER_READY: "server:ready",
  SERVER_ERROR: "server:error",
} as const;

export const allSessionKeyVariable = ["roomDetails", "userDetails"] as const;

export type RoomSessionVariableType = (typeof allSessionKeyVariable)[number];
export type RoomChatSocketEventType =
  (typeof SocketPubEvents)[keyof typeof SocketPubEvents];
