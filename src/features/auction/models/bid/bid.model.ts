import { Schema, model, Document } from "mongoose";

interface IBid extends Document {
  amount: number;
  bidder: Schema.Types.ObjectId;
  auction: Schema.Types.ObjectId;
  createdAt: Date;
}

const bidSchema = new Schema<IBid>(
  {
    amount: { type: Number, required: true },
    bidder: { type: Schema.Types.ObjectId, ref: "User", required: true },
    auction: {
      type: Schema.Types.ObjectId,
      ref: "AuctionDetails",
      required: true,
    },
  },
  { timestamps: true }
);

export const BidModel = model<IBid>("Bid", bidSchema);
