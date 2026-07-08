import { Schema, model, Document } from "mongoose";

interface IWishList extends Document {
  user: Schema.Types.ObjectId;
  machinery: Schema.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const wishListSchema = new Schema<IWishList>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    machinery: {
      type: Schema.Types.ObjectId,
      ref: "Machinery",
      required: true,
    },
  },
  { timestamps: true }
);

wishListSchema.index({ user: 1, machinery: 1 }, { unique: true });

export const WishListModel = model<IWishList>("WishList", wishListSchema);
