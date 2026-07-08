import { AUCTION_MODEL_ENUMS } from "../../models/auction/auction.model.enum";
import { AuctionDetailsModel } from "../../models/auction/auction.model";
import { withMongoTransaction } from "@/utils/mongo.helper";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { MACHINERY_MODEL_ENUMS } from "@/features/machinery/models/machinery/machinery.model.enum";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { auctionRepository } from "../../repositories/auction.repository";

class AuctionLifecycleService {

    private readonly BATCH_SIZE = 100;
    private isRunning = false;

    async processAuctionLifecycle() {

        const now = new Date();
        let lastId: MongoObjectId | null = null;

        if (this.isRunning) {
            console.log("Auction lifecycle already running. Skipping...");
            return;
        }
        this.isRunning = true;

        try {
            console.log("⏳ Cron job started at", now.toISOString());

            //CLOSE EXPIRED AUCTIONS
            while (true) {
                const query: any = {
                    endDate: { $lte: now },
                    approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED,
                    status: { $ne: AUCTION_MODEL_ENUMS.STATUS.CLOSED },
                    ...(lastId && { _id: { $gt: lastId } }),
                };

                const expiredAuctions = await AuctionDetailsModel.find(query)
                    .sort({ _id: 1 })
                    .limit(this.BATCH_SIZE);

                if (!expiredAuctions.length) break;


                const withBidAuctions = expiredAuctions.filter(
                    (a) => (a.bids?.length ?? 0) > 0
                );
                const zeroBidAuctions = expiredAuctions.filter(
                    (a) => (a.bids?.length ?? 0) === 0
                );

                const soldMachineryIds = withBidAuctions
                    .map((a) => a.machinery)
                    .filter(Boolean);

                const zeroBidMachineryIds = zeroBidAuctions
                    .map((a) => a.machinery)
                    .filter(Boolean);

                const zeroBidAuctionIds = zeroBidAuctions.map((a) => a._id);

                await withMongoTransaction(async (session) => {

                    // Closing all expired auctions
                    const bulkOps = expiredAuctions.map((auction) => ({
                        updateOne: {
                            filter: { _id: auction._id },
                            update: {
                                $set: {
                                    status: AUCTION_MODEL_ENUMS.STATUS.CLOSED,
                                    isSold: (auction.bids?.length ?? 0) > 0,
                                    updatedAt: now,
                                },
                            },
                        },
                    }));

                    await AuctionDetailsModel.bulkWrite(bulkOps, { session });

                    // Mark machinery WITH bids as SOLD
                    if (soldMachineryIds.length) {
                        await Machinery.updateMany(
                            { _id: { $in: soldMachineryIds } },
                            {
                                $set: {
                                    availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.SOLD,
                                    auctionRunningStatus:
                                        MACHINERY_MODEL_ENUMS.AUCTION_RUNNING_STATUS.CLOSED,
                                    auctionUpdatedAt: now,
                                },
                            },
                            { session }
                        );
                    }

                    // Reseting zero-bid machinery back to AVAILABLE
                    if (zeroBidMachineryIds.length) {
                        await Machinery.updateMany(
                            { _id: { $in: zeroBidMachineryIds } },
                            {
                                $set: {
                                    isAuctionAllow: false,
                                    isMakeOfferable: true,
                                    listings: MACHINERY_MODEL_ENUMS.LISTINGS.BUY_NOW,
                                    auction: null,
                                    availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
                                },
                                $unset: {
                                    auctionRunningStatus: 1,
                                    auctionUpdatedAt: 1,
                                    auctionApprovedAt: 1,
                                    auctionApprovalStatus: 1,
                                },
                            },
                            { session }
                        );

                        // Deleting zero-bid auction records
                        await AuctionDetailsModel.deleteMany(
                            { _id: { $in: zeroBidAuctionIds } },
                            { session }
                        );

                        console.log(
                            `🔧 Updated ${zeroBidMachineryIds.length} zero-bid machinery items`
                        );
                    }
                });

                console.log(`✔️ Processed ${expiredAuctions.length} expired auctions`);

                lastId =
                    expiredAuctions[expiredAuctions.length - 1]
                        ._id as MongoObjectId;
            }

            // ACTIVATING UPCOMING AUCTIONS
            await withMongoTransaction(async (session) => {
                const auctionsToActivate = await AuctionDetailsModel.find(
                    {
                        startDate: { $lte: now },
                        endDate: { $gt: now },
                        status: AUCTION_MODEL_ENUMS.STATUS.UPCOMING,
                        approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED,
                    },
                    { _id: 1, machinery: 1 }
                )
                    .session(session)
                    .lean();

                if (!auctionsToActivate.length) return;

                const auctionIds = auctionsToActivate.map((a) => a._id);

                const { auctions } = await auctionRepository.syncAuctionsWithMachinery({
                    auctionIds,
                    updatePayload: {
                        status: AUCTION_MODEL_ENUMS.STATUS.ACTIVE,
                    },
                    ignoreErrors: true,
                    session,
                });

                console.log("Activated Auctions:", auctions.length);
            });

            console.log("✅ Cron job completed");
        } catch (error) {
            console.error("❌ Cron job error:", error);
        }
        finally {
            this.isRunning = false;
        }

    }
}

export const auctionLifecycleService = new AuctionLifecycleService()