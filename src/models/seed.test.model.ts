import { MongoObjectId } from "@/types/mongo/mongo.type";
import { Schema, model } from "mongoose";

interface ISeed {
  status: string,
  userId: MongoObjectId
}

const seedTestSchema = new Schema<ISeed>(
  {
    status: { type: String },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

export const SeedTestModal = model<ISeed>("Seed", seedTestSchema);
