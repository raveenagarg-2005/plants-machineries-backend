import { ApiError } from "../../../helper/error-handler/ApiError";
import { Machinery } from "../../machinery/models/machinery/machinery.model";
import { WishListModel } from "../models/wishlist.model";
import { MongoObjectId } from "../../../types/mongo/mongo.type";

class WishlistService {
  async addToWishList(options: {
    machineryId: MongoObjectId;
    userId: MongoObjectId;
  }) {
    const { machineryId, userId } = options;

    const machinery = await Machinery.findOne(
      { _id: machineryId, allowForListingStatus: "approved" },
      { _id: 1 },
    );
    if (!machinery) {
      throw new ApiError(404, "Machinery not found");
    }

    const result = await WishListModel.updateOne(
      {
        user: userId,
        machinery: machineryId,
      },
      {
        $setOnInsert: {
          user: userId,
          machinery: machineryId,
        },
      },
      { upsert: true },
    );
    return {
      success: result.upsertedCount > 0,
      message:
        result.upsertedCount > 0
          ? "Machinery added to wishlist"
          : "Machinery already in wishlist",
    };
  }
  async removeFromWishList(options: {
    machineryId: MongoObjectId;
    userId: MongoObjectId;
  }) {
    const { machineryId, userId } = options;
    const wishList = await WishListModel.findOneAndDelete({
      user: userId,
      machinery: machineryId,
    }).select("_id");

    return {
      success: Boolean(wishList),
      message: wishList
        ? "Machinery removed from wishlist"
        : "Machinery already removed from wishlist",
    };
  }
  async getWishList(options: { userId: MongoObjectId }) {
    const { userId } = options;

    const wishList = await WishListModel.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate({
        path: "machinery",
        select: "title description price  thumbnail seller location hours condition",
        populate: {
          path: "thumbnail",
          select: "path fileMeta"
        },
      });
    return wishList;
  }
}

export const wishlistService = new WishlistService();
