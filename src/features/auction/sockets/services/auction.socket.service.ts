import { emitSocketEvent } from "@/sockets/helper/room.socket.helper";

import { GlobalAppSocket } from "@/sockets/types/socket.types";


class AuctionPublishServiceClass {
  private io?: GlobalAppSocket;

  setIO(io: GlobalAppSocket) {
    this.io = io;
  }

  broadcastAuctionUpdate = () => {
    if (!this.io) {
      console.warn("Socket.IO not initialized yet");
      return;
    }

    emitSocketEvent(this.io, "auction:update", {
      message: "Auction list update.",
    });
  };
}

export const auctionPublisher = new AuctionPublishServiceClass();

