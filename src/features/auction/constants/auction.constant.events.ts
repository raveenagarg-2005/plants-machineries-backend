
export const auctionSubEvents = {
  // These are actions the USER is doing so client inform the server.
  AUCTION_BID_PLACED: "auction:bid:placed",
  DISCONNECT: "disconnect",
} as const;

export const auctionPubEvents = {
  AUCTION_UPDATE: "auction:update"

} as const;

// export const allSessionKeyVariable = ["roomDetails", "userDetails"] as const;

// export type RoomChatSocketEventType =
//   (typeof SocketPubEvents)[keyof typeof SocketPubEvents];

export type AuctionSocketEventType =
  (typeof auctionPubEvents)[keyof typeof auctionPubEvents];
