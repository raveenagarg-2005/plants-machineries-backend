import { Schema, model, Types, Model } from "mongoose";
import { MongoObjectId } from "../../../../types/mongo/mongo.type";
import { IBaseFile } from "../../../file/model/file.model";
import { IPopulatedUser } from "../../../user/models/user/user.model";
import { fileHelper } from "../../../file/helper/file.helper";
import { IFileRefStatics } from "../../../file/interfaces/file.interface";
import { MACHINERY_MODEL_ENUMS, MachineryAllowForlistingStatus, MachineryAvailability, MachineryCondition, MachineryListingType, MachineryRuningType, MachineryStatus, MachineryVisibility } from "./machinery.model.enum";
import { AUCTION_MODEL_ENUMS, AuctionAppovedByAdminStatus, AuctionStatus } from "@/features/auction/models/auction/auction.model.enum";
import { IAuctionDetails } from "@/features/auction/models/auction/auction.model";


export interface IBaseMachinery {
  _id: MongoObjectId,
  title: string;
  description: string;
  details: string;
  condition: MachineryCondition;
  hours?: number;
  unitsType: "units" | "sets";
  units: number;
  price?: number;
  images: MongoObjectId[];
  thumbnail: MongoObjectId;
  videos?: string[];
  features: string;
  modelNo: string;
  modelYear: string;
  sku: string;
  serialNo: string;
  location: string;
  category: Schema.Types.ObjectId;
  companyProfileId: Schema.Types.ObjectId;
  allowForListingStatus: MachineryAllowForlistingStatus;


  rejectReason?: string;
  subCategory: Schema.Types.ObjectId;
  mediaAttach: Schema.Types.ObjectId;
  brand: Schema.Types.ObjectId;
  viewCount: number;
  seller: Types.ObjectId;
  isPremium?: boolean;
  //** Auction Related Fields */
  auction?: Schema.Types.ObjectId;
  isAuctionAllow?: boolean;
  //** inspected */
  isInspected?: boolean;
  //** Other  */
  isMakeOfferable?: boolean;
  isVerifiedSellerItem: boolean;
  listings: MachineryListingType
  isEditable?: boolean;
  isEditBy?: "admin" | "seller";
  runningType?: MachineryRuningType
  kilometers?: number;
  isActive: boolean;

  hasPendingUpdates: boolean;
  status: MachineryStatus;
  availability: MachineryAvailability;
  visibility: MachineryVisibility;


  auctionApprovalStatus?: AuctionAppovedByAdminStatus;
  auctionRunningStatus?: AuctionStatus;
  sellerLastEditedAt: Date
  auctionUpdatedAt?: Date
  auctionApprovedAt?: Date
  publishedAt: Date
}

export interface IPopulatedMachinery extends Omit<
  IBaseMachinery,
  "images" | "thumbnail" | "companyProfileId" | "seller" | "auction"
> {
  auction: IAuctionDetails,
  images: IBaseFile[];
  thumbnail: IBaseFile;
  companyProfileId: IBaseFile;
  seller: IPopulatedUser;
}

const machinerySchema = new Schema<IBaseMachinery>(
  {
    title: { type: String, required: true, lowercase: true },
    description: { type: String, required: true },
    details: { type: String, required: true },

    unitsType: { type: String, enum: ["units", "sets"], default: "units" },
    units: { type: Number, min: 1, max: 100, default: 1 },
    price: { type: Number },
    images: {
      type: [{ type: Schema.Types.ObjectId, ref: "File", required: true }],
      validate: [
        (val: MongoObjectId[]) => val.length > 0,
        "At least one image file is required",
      ],
    },
    thumbnail: { type: Schema.Types.ObjectId, ref: "File", required: true },
    videos: { type: [String] },
    features: { type: String, required: true },
    modelNo: { type: String, required: true },
    modelYear: { type: String, required: true },
    sku: { type: String, required: true },
    serialNo: { type: String, required: true },
    location: { type: String, required: true },

    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    subCategory: {
      type: Schema.Types.ObjectId,
      ref: "SubCategory",
      required: true,
    },
    brand: { type: Schema.Types.ObjectId, ref: "Brand", required: true },
    seller: { type: Schema.Types.ObjectId, ref: "User" },

    companyProfileId: { type: Schema.Types.ObjectId, ref: "CompanyProfile" },


    allowForListingStatus: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS),
      default: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.PENDING,
    },


    //------------------------------New fields-----------------------------------------
    status: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.STATUS),
      default: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
    },

    availability: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.AVAILABILITY),
      default: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
    },

    visibility: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.VISIBILITY),
      default: MACHINERY_MODEL_ENUMS.VISIBILITY.DRAFT,
    },

    hasPendingUpdates: {
      type: Boolean,
      default: false
    },
    //-----------------------------------------------------------------------

    rejectReason: {
      type: String,
      required: [
        function (this: any) {
          return this.allowForListingStatus === MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.REJECTED;
        },
        "Reject reason is required when status is rejected.",
      ],
    },

    viewCount: { type: Number, default: 0 },

    auction: {
      type: Schema.Types.ObjectId,
      ref: "AuctionDetails",
      default: function (this: IBaseMachinery) {
        return this?.listings === MACHINERY_MODEL_ENUMS.LISTINGS.BUY_NOW || this?.isMakeOfferable
          ? null
          : undefined;
      },
    },

    isInspected: { type: Boolean, default: false },
    isVerifiedSellerItem: { type: Boolean, default: false },
    isEditable: { type: Boolean, default: false },
    isEditBy: { type: String, enum: ["admin", "seller"], default: "seller" },

    listings: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.LISTINGS),
      default: MACHINERY_MODEL_ENUMS.LISTINGS.BUY_NOW
    },


    condition: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.CONDITION),
      default: MACHINERY_MODEL_ENUMS.CONDITION.NEW,
    },

    runningType: {
      type: String,
      enum: Object.values(MACHINERY_MODEL_ENUMS.RUNNING_TYPE),
    },
    kilometers: { type: Number },

    hours: { type: Number },


    isActive: {
      type: Boolean,
      default: true,
    },
    sellerLastEditedAt: {
      type: Date,
    },

    publishedAt: {
      type: Date,
    },



    isMakeOfferable: { type: Boolean, default: false },
    isPremium: { type: Boolean, default: false },
    isAuctionAllow: { type: Boolean, default: false },


    auctionApprovalStatus: {
      type: String,
      enum: Object.values(AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN),
    },

    auctionRunningStatus: {
      type: String,
      enum: Object.values(AUCTION_MODEL_ENUMS.STATUS)
    },

    auctionUpdatedAt: {
      type: Date,
    },

    auctionApprovedAt: {
      type: Date
    },




  },
  {
    timestamps: true,
  },
);

machinerySchema.index({
  status: 1,
  visibility: 1,
  allowForListingStatus: 1,
  isActive: 1,
});

machinerySchema.index({ seller: 1, status: 1 });

machinerySchema.index({
  category: 1,
  subCategory: 1,
  status: 1,
  visibility: 1,
});

machinerySchema.index({ price: 1 });

machinerySchema.index({
  isAuctionAllow: 1,
  auctionRunningStatus: 1,
});

machinerySchema.index({ location: 1 });

machinerySchema.plugin(fileHelper.fileRefPlugin, {
  fields: ["images", "thumbnail"]
});

interface IMachineryModel
  extends Model<IBaseMachinery>,
  IFileRefStatics<IBaseMachinery> {
}

export const Machinery = model<IBaseMachinery, IMachineryModel>(
  "Machinery",
  machinerySchema
);