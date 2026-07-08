// controllers/auction.controller.ts
import { Types } from "mongoose";
import { AuctionDetailsModel } from "../../models/auction/auction.model";
import { BidModel } from "../../models/bid/bid.model";
import { InvoiceModel } from "@/features/invoice/models/invoice.model";
import { ENV } from "@/config/env.config";
import { auctionPublisher } from "@features/auction/sockets/services/auction.socket.service";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { withMongoTransaction } from "@/utils/mongo.helper";
import { ApiError, ForbiddenError } from "@/helper/error-handler/ApiError";
import { Machinery } from "@features/machinery/models/machinery/machinery.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { AUCTION_MODEL_ENUMS } from "../../models/auction/auction.model.enum";
import { auctionRepository } from "../../repositories/auction.repository";





class AuctionManagementService {

    private validateStatusTransition = ({
        current,
        next,
        startDate,
        endDate,
        updatableFields,
    }: {
        current: string;
        next: string;
        startDate: Date;
        endDate: Date;
        updatableFields: any;
    }): string | null => {
        const now = new Date();
        if (current === "upcoming" && next === "active" && now < startDate) {
            return "Cannot activate auction before its start date";
        }
        if (current === "active" && next === "closed" && now < endDate) {
            return "Cannot close auction before its end date";
        }
        if (current === next) return null;
        const allowed = updatableFields[current] || [];
        if (!allowed.includes("status"))
            return `Invalid status change from '${current}' to '${next}'`;
        return null;
    };

    async updateAuction(options: { auctionId: MongoObjectId, payload: any }) {

        const { auctionId, payload = {} } = options ?? {}

        const auction = await AuctionDetailsModel.findById(auctionId);
        if (!auction) {
            throw new NotFoundError("Auction not found")
        }

        const machinery = await Machinery.findOne({ auction: auctionId });
        if (!machinery) {
            throw new NotFoundError("Associated machinery not found")
        }

        const currentStatus = auction.status;

        // Check if this is the "no bids + closed + not sold" edge case
        const noBids = (await BidModel.countDocuments({ auction: auction._id })) === 0;

        const isEditableByAdmin =
            currentStatus === "closed" && !auction.isSold && noBids;

        const updatableFields: Record<string, string[]> = {
            upcoming: [
                "type",
                "startPrice",
                "bidIncrement",
                "startDate",
                "endDate",
                "status",
            ],
            active: ["status"],
            closed: [
                "type",
                "startPrice",
                "bidIncrement",
                "startDate",
                "endDate",
                "status",
            ],
        };

        // Validate status transition unless in edge case
        if ("status" in payload && !isEditableByAdmin) {
            const error = this.validateStatusTransition(
                {
                    current: currentStatus,
                    next: payload.status,
                    startDate: auction.startDate,
                    endDate: auction.endDate,
                    updatableFields: updatableFields
                });
            if (error) {
                throw new BadRequestError(error)
            }

            // If admin is closing and there are bids, set sold info
            if (currentStatus === "active" && payload.status === "closed") {
                const highestBid = await BidModel.findOne({ auction: auction._id })
                    .sort({ amount: -1 })
                    .lean();

                if (highestBid) {
                    auction.soldPrice = highestBid.amount;
                    auction.highestBidAmount = highestBid.amount;
                    auction.bid_winner_buyer = new Types.ObjectId(
                        highestBid.bidder.toString(),
                    );
                    auction.currentBid = highestBid.amount;
                }
            }
        }

        if (
            ("startDate" in payload || "endDate" in payload) &&
            !isEditableByAdmin
        ) {
            const newStart = new Date(payload.startDate || auction.startDate);
            const newEnd = new Date(payload.endDate || auction.endDate);
            if (newEnd <= newStart) {
                throw new BadRequestError("End date must be after start date")
            }
        }

        auction.approvedByAdmin = "approved";
        auction.highestBidder = undefined;
        auction.isSold = false;
        auction.bids = [];
        machinery.isMakeOfferable = false;
        machinery.isPremium = false;
        machinery.isAuctionAllow = true;
        machinery.listings = "auction";
        await InvoiceModel.deleteOne({ auction: auction._id });
        await BidModel.deleteMany({ auction: auction._id });

        Object.assign(auction, payload);
        await machinery.save();
        await auction.save();

        auctionPublisher.broadcastAuctionUpdate();
        return auction.toObject();

    }


    async updateApprovedAuctionStatus(
        options: {
            auctionId: MongoObjectId
            payload: any
        }
    ) {
        const { auctionId, payload = {} } = options ?? {}

        const { approvedByAdmin, rejectReason = "" } = payload;

        if (!approvedByAdmin) {
            throw new ApiError(400, "approvedByAdmin is required")
        }

        if (approvedByAdmin === "rejected" && !rejectReason) {
            throw new ApiError(400, "rejectReason is required when status is rejected")
        }

        const { auction } = await withMongoTransaction(async (session) => {

            const targetAuction = await AuctionDetailsModel.findOne({
                _id: auctionId,
                approvedByAdmin: { $ne: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED, }

            })
            if (!targetAuction) {
                throw new NotFoundError("No auction found to update")
            }
            const now = new Date()
            const machineryUpdatePayload = approvedByAdmin == AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED
                ? {
                    isAuctionAllow: true,
                    isMakeOfferable: false,
                    listings: "auction" as const,
                    auctionUpdatedAt: now,
                    auctionApprovedAt: now,
                    isEditable: false
                } : {
                    isEditable: true
                }

            const auctionSetPayload =
                approvedByAdmin === AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED
                    ? {
                        approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED,
                        auctionApprovedAt: now
                    }
                    : {
                        approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.REJECTED,
                        rejectReason
                    };

            const auctionUnsetPayload: Record<string, 1> =
                approvedByAdmin === AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED
                    ? {
                        rejectReason: 1
                    }
                    : {};


            await auctionRepository.syncAuctionsWithMachinery({
                auctionIds: [auctionId],
                session,
                unsetPayload: auctionUnsetPayload,
                updatePayload: auctionSetPayload,
                machineryUpdatePayload
            })

            return { auction: targetAuction }
        })



        const title =
            approvedByAdmin === "approved"
                ? "Auction Approved 🎉"
                : "Auction Not Approved";

        const message =
            approvedByAdmin === "approved"
                ? "Your machinery listing is now live in the auction. You can start receiving bids."
                : "Your machinery listing was not approved. Please review the details and update your listing to resubmit.";

        notifyHubService.notify(["in-app"], {
            inApp: {
                title,
                message,
                recipientId: auction.seller_id as Types.ObjectId,
                moduleType: "AuctionDetails",
                moduleRefId: auction._id as Types.ObjectId,
                click_link: `${ENV.CLIENT_URL}/user-panel/auctions`,
            }
        });

        return auction


    }




    async submitSellerAuctionRequest(options: { userId: MongoObjectId, payload: any }) {

        const { payload, userId } = options ?? {}
        const {
            machinery,
            auctionType,
            startPrice,
            bidIncrement,
            startDate,
            endDate,
            status,
            seller_id,
        } = payload;



        const { existingMachinery } = await withMongoTransaction(async (session) => {
            const now = new Date();
            // Await the database call
            const existingMachinery = await Machinery.findById(machinery).populate(
                "seller",
                "firstName"
            );
            if (!existingMachinery) {
                throw new NotFoundError("Machinery not found")

            }

            const isAuctionAlradyExists = await AuctionDetailsModel.findOne({
                machinery: existingMachinery._id,
            });
            if (isAuctionAlradyExists) {
                throw new NotFoundError("Auction already exists for this machinery")
            }

            const auction = await auctionRepository.createAuctionWithMachinery({
                machineryId: existingMachinery._id,
                payload: {
                    auctionType: auctionType || ["standard"],
                    startPrice,
                    bidIncrement,
                    currentBid: startPrice,
                    startDate,
                    endDate,
                    status: status || "upcoming",
                    machinery,
                    seller_id: seller_id || existingMachinery.seller,
                },
                machineryUpdatePayload: {
                    sellerLastEditedAt: now,
                },
                session
            })
            return { existingMachinery, auction }
        })


        const sellerName =
            typeof existingMachinery.seller === "object" &&
                "firstName" in existingMachinery.seller
                ? existingMachinery.seller.firstName
                : "Seller";

        notifyHubService.notifyAllAdmins({
            title: "New Auction Created",
            message: `An auction for machinery "${existingMachinery.title}" has been created by ${sellerName}.`,
            moduleRefId: existingMachinery._id as Types.ObjectId,
            senderId: userId ? userId : undefined,
            moduleType: "Machinery",
            // image: existingMachinery.thumbnail,
            click_link: `${ENV.ADMIN_CLIENT_URL}/admin/dashboard/auctions-request`,
        });

    }

    async resubmitSellerAuctionRequest(options: { userId: MongoObjectId, auctionId: MongoObjectId, payload: any }) {
        const now = new Date();
        const { auctionId, payload = {}, userId } = options ?? {}

        const { machinery } = await withMongoTransaction(async (session) => {


            const auction = await AuctionDetailsModel.findById(auctionId).session(session);
            if (!auction) {
                throw new ApiError(404, "Auction not found");
            }
            if (auction.approvedByAdmin === "approved") {
                throw new ApiError(400, "Cannot update auction that has already been approved by admin.");
            }
            if (auction.approvedByAdmin == "pending") {
                throw new ApiError(400, "Cannot update auction in pending approval status. Please wait for admin approval.");
            }

            const machinery = await Machinery.findOne({
                auction: auction._id,
            }).populate("seller", "firstName").session(session);

            if (!machinery) {
                throw new ApiError(404, "Associated machinery not found")
            }

            if ("startDate" in payload || "endDate" in payload) {
                const newStart = new Date(payload.startDate || auction.startDate);
                const newEnd = new Date(payload.endDate || auction.endDate);
                if (newEnd <= newStart) {
                    throw new BadRequestError("End date must be after start date")

                }
            }

            await auctionRepository.syncAuctionsWithMachinery({
                auctionIds: [auctionId],
                session,
                updatePayload: {
                    approvedByAdmin: "pending",
                    startPrice: payload.startPrice,
                    bidIncrement: payload.bidIncrement,
                    currentBid: payload.currentBid,
                    startDate: payload.startDate,
                    endDate: payload.endDate
                },
                machineryUpdatePayload: {
                    isAuctionAllow: false,
                    sellerLastEditedAt: now,
                    isEditable: false
                }
            })
            return {
                machinery
            }

        })


        const sellerName =
            typeof machinery.seller === "object" && "firstName" in machinery.seller
                ? machinery.seller.firstName
                : "Seller";

        notifyHubService.notifyAllAdmins({
            title: "Auction Updated",
            message: `The auction for machinery "${machinery.title}" has been updated by ${sellerName}.`,
            moduleRefId: machinery._id as Types.ObjectId,
            senderId: userId ? userId : undefined,
            moduleType: "Machinery",
            // image: machinery.thumbnail, // optionally use updated image if applicable
            click_link: `${ENV.ADMIN_CLIENT_URL}/admin/dashboard/auctions-request`,
        });


    }

    async revokeSellerAuctionRequest(options: {
        userId: MongoObjectId;
        auctionId: MongoObjectId;
    }) {
        const { auctionId, userId } = options ?? {};

        await withMongoTransaction(async (session) => {
            const auction = await AuctionDetailsModel
                .findOne({ _id: auctionId, seller_id: userId })
                .session(session);

            if (!auction) {
                throw new NotFoundError("Auction not found.");
            }

            if (auction.approvedByAdmin === "pending") {
                throw new ForbiddenError(
                    "This auction request is currently pending review and cannot be revoked at the moment."
                );
            }

            if (auction.approvedByAdmin === "approved") {
                throw new ForbiddenError(
                    "Approved auctions cannot be revoked."
                );
            }

            await auctionRepository.deleteAuction({
                auctionId,
                session,
                ignoreErrors: true
            });
        });
    }

}

export const auctionManagementService = new AuctionManagementService();
