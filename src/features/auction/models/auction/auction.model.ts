import { model, Schema, Types } from "mongoose";
import { AUCTION_MODEL_ENUMS, AuctionAppovedByAdminStatus, AuctionStatus, AuctionType } from "./auction.model.enum";

export interface IAuctionDetails {
  //** start for create auction */
  auctionType: AuctionType[]
  startPrice: number;
  bidIncrement: number;
  currentBid: number;
  startDate: Date;
  endDate: Date;
  status: AuctionStatus;
  machinery: Types.ObjectId;
  //** end */
  reservePrice?: number;
  isSold: boolean;
  soldPrice: number;
  highestBidAmount?: number;
  highestBidder?: Types.ObjectId;
  bid_winner_buyer?: Types.ObjectId;
  bids: Types.ObjectId[];
  seller_id?: Types.ObjectId;
  approvedByAdmin?: AuctionAppovedByAdminStatus;
  rejectReason?: string;
  auctionApprovedAt?: Date;
}

// Auction Details Schema
const auctionDetailsSchema = new Schema<IAuctionDetails>(
  {
    seller_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    machinery: {
      type: Schema.Types.ObjectId,
      ref: "Machinery",
      required: true,
    },

    auctionType: {
      type: [String],
      enum: Object.values(AUCTION_MODEL_ENUMS.AUCTION_TYPE),
      required: true,
      default: [AUCTION_MODEL_ENUMS.AUCTION_TYPE.STANDARD],
    },
    startPrice: { type: Number, required: true },
    reservePrice: { type: Number }, // optional
    bidIncrement: { type: Number, required: true },
    currentBid: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: Object.values(AUCTION_MODEL_ENUMS.STATUS),
      required: true,
    },
    approvedByAdmin: {
      type: String,
      enum: Object.values(AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN),
      default: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.PENDING,
    },
    rejectReason: {
      type: String,
      required: [
        function (this: any) {
          return this.approvedByAdmin === AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.REJECTED;
        },
        "Reject reason is required when status is rejected.",
      ],
    },

    isSold: { type: Boolean, default: false },
    soldPrice: { type: Number, default: 0 },
    highestBidAmount: {
      type: Number,
      default: 0,
    },
    highestBidder: { type: Schema.Types.ObjectId, ref: "User" },
    bid_winner_buyer: { type: Schema.Types.ObjectId, ref: "User" },


    bids: [{ type: Schema.Types.ObjectId, ref: "Bid" }],


    auctionApprovedAt: { type: Date },

  },
  { timestamps: true }
);

auctionDetailsSchema.virtual("allBids", {
  ref: "Bid",
  localField: "bids",
  foreignField: "_id",
});

export const AuctionDetailsModel = model<IAuctionDetails>(
  "AuctionDetails",
  auctionDetailsSchema
);
