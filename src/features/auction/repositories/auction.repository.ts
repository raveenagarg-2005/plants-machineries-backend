import { MongoObjectId } from "@/types/mongo/mongo.type";
import { AuctionDetailsModel, IAuctionDetails } from "../models/auction/auction.model";
import { IBaseMachinery, Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { AnyBulkWriteOperation, ClientSession } from "mongoose";
import { NotFoundError } from "@/helper/error-handler/ApiError";
import { AUCTION_MODEL_ENUMS } from "../models/auction/auction.model.enum";


class AuctionRepository {
    async createAuctionWithMachinery({
        machineryId,
        payload,
        machineryUpdatePayload = {},
        machineryUnsetPayload = {},
        session
    }: {
        machineryId: MongoObjectId,
        payload: Partial<IAuctionDetails>,
        machineryUpdatePayload?: Partial<IBaseMachinery>,
        machineryUnsetPayload?: Record<string, 1>,
        session: ClientSession
    }) {
        const now = new Date();

        const [auction] = await AuctionDetailsModel.create(
            [
                {
                    ...payload,
                    machinery: machineryId,
                    createdAt: now,
                    updatedAt: now
                }
            ],
            { session }
        );

        const machineryUpdateResult = await Machinery.updateOne(
            { _id: machineryId },
            {
                $set: {
                    auction: auction._id,
                    auctionRunningStatus: auction.status,
                    auctionApprovalStatus: auction.approvedByAdmin,
                    auctionUpdatedAt: now,

                    ...machineryUpdatePayload
                },

                ...(Object.keys(machineryUnsetPayload).length > 0 && {
                    $unset: machineryUnsetPayload
                })
            },
            { session }
        );

        if (machineryUpdateResult.matchedCount === 0) {
            throw new NotFoundError("Associated machinery not found");
        }

        return { auction };
    }


    async syncAuctionsWithMachinery({
        auctionIds,
        updatePayload,
        unsetPayload = {},
        machineryUpdatePayload = {},
        machineryUnsetPayload = {},
        ignoreErrors = false,
        session
    }: {
        auctionIds: MongoObjectId[],
        updatePayload: Partial<IAuctionDetails>,
        unsetPayload?: Record<string, 1>,
        machineryUpdatePayload?: Partial<IBaseMachinery>,
        machineryUnsetPayload?: Record<string, 1>,
        ignoreErrors?: boolean;
        session: ClientSession
    }) {
        const now = new Date();

        await AuctionDetailsModel.updateMany(
            {
                _id: { $in: auctionIds }
            },
            {
                $set: {
                    ...updatePayload,
                    updatedAt: now
                },
                ...(Object.keys(unsetPayload).length > 0 && {
                    $unset: unsetPayload
                })
            },
            { session }
        );

        const auctions = await AuctionDetailsModel.find({
            _id: { $in: auctionIds }
        })
            .select("status approvedByAdmin machinery")
            .session(session);


        if (!auctions.length) {
            if (ignoreErrors) {
                return { auctions: [] };
            }
            throw new NotFoundError("Auctions not found");
        }
        const bulkOps: AnyBulkWriteOperation<IBaseMachinery>[] = auctions.map(
            (auction) => ({
                updateOne: {
                    filter: {
                        _id: auction.machinery,
                    },
                    update: {
                        $set: {
                            auction: auction._id,
                            auctionRunningStatus: auction.status,
                            auctionApprovalStatus: auction.approvedByAdmin,
                            auctionUpdatedAt: now,
                            ...machineryUpdatePayload,
                        },
                        ...(Object.keys(machineryUnsetPayload).length > 0 && {
                            $unset: machineryUnsetPayload,
                        }),
                    } as any,
                },
            })
        );

        if (!bulkOps.length) {
            if (ignoreErrors) return { auctions };
            throw new NotFoundError("Associated machinery not found");
        }


        const result = await Machinery.bulkWrite(bulkOps, { session });

        if (result.matchedCount === 0 && !ignoreErrors) {
            throw new NotFoundError("Associated machinery not found");
        }

        return { auctions };
    }

    async deleteAuction({
        auctionId,
        ignoreErrors = false,
        session
    }: {
        auctionId: MongoObjectId,
        ignoreErrors?: boolean;
        session: ClientSession
    }) {
        const deletedAuction = await AuctionDetailsModel.findOneAndDelete({
            _id: auctionId,
            approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.REJECTED
        })

        if (!deletedAuction) {
            if (ignoreErrors) {
                return { deletedAuction: null };
            }
            throw new NotFoundError("Auction not found");
        }

        const result = await Machinery.updateOne(
            {
                _id: deletedAuction?.machinery
            },

            {
                $set: {
                    isEditable: true
                },
                $unset: {
                    auction: 1,
                    auctionRunningStatus: 1,
                    auctionApprovalStatus: 1,
                    auctionUpdatedAt: 1,
                    auctionApprovedAt: 1
                }
            },
            { session });

        if (result.matchedCount === 0 && !ignoreErrors) {
            throw new NotFoundError("Associated machinery not found");
        }

        return { deletedAuction };
    }
}

export const auctionRepository = new AuctionRepository()