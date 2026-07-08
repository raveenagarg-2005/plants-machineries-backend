import { BadRequestError, ForbiddenError, NotFoundError } from "@/helper/error-handler/ApiError";
import { AuctionDetailsModel } from "../../models/auction/auction.model";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { formatPrice } from "@/utils/formatPrice";
import { ENV } from "@/config/env.config";
import { auctionPublisher } from "../../sockets/services/auction.socket.service";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { BidModel } from "../../models/bid/bid.model";
import { User } from "@/features/user/models/user/user.model";
import { escapeRegExp } from "@/utils/helper";
import { getPaginatedResult } from "@/utils/getPaginatedResult";
import { InvoiceModel } from "@/features/invoice/models/invoice.model";

class BidService {

    async createBid(options: { auctionId: MongoObjectId, userId: MongoObjectId, payload: { amount: any } }) {

        const { auctionId, payload, userId } = options ?? {}
        const { amount } = payload ?? {};

        const [bidder, auction] = await Promise.all([
            User.findById(userId).select("firstName isAllowBid"),
            AuctionDetailsModel.findById(auctionId)
                .populate("machinery", "title seller"),
        ]);


        if (!bidder) {
            throw new NotFoundError(
                "No bidder found to process this request",
            );
        }

        if (!bidder.isAllowBid) {
            throw new ForbiddenError("You are not permitted to perform this action.");
        }

        if (!auction) {
            throw new NotFoundError("Auction not found");
        }

        if (auction.status !== "active") {
            throw new BadRequestError("Auction is not active");
        }


        const now = new Date();


        if (now > auction.endDate) {
            throw new BadRequestError("Auction has already ended");
        }

        const minBid = auction.currentBid + auction.bidIncrement;
        if (amount < minBid) {
            throw new BadRequestError(
                `Bid must be at least ${formatPrice(minBid)}`,
            );
        }



        const timeRemaining = auction.endDate.getTime() - now.getTime();

        const shouldExtendAuction =
            timeRemaining <= 2 * 60 * 1000;



        if (shouldExtendAuction) {
            auction.endDate = new Date(
                now.getTime() + 2 * 60 * 1000,
            );
        }





        const bid = await BidModel.create({
            amount,
            bidder: bidder._id,
            auction: auction._id,
        });

        auction.bids.push(bid._id as any);
        auction.currentBid = amount;
        auction.highestBidAmount = amount;
        auction.highestBidder = bidder._id;


        await auction.save();

        const machinery = auction.machinery as any;

        /* ----------------------------------------------------
        |  NOTIFICATION SECTION
        -----------------------------------------------------*/

        const formattedAmount = formatPrice(amount);

        const notificationTitle = "New Bid Placed";

        const notificationMessage = `${bidder.firstName} placed a bid of ${formattedAmount}`;

        const clientAuctionUrl = `${ENV.CLIENT_URL}/auction/${auction._id}`



        notifyHubService.notify(["in-app"], {
            inApp: {
                title: notificationTitle,
                message: notificationMessage,
                recipientId: machinery?.seller,
                moduleType: "Bid",
                moduleRefId: auction._id,
                senderId: bidder._id,
                click_link: clientAuctionUrl,
            },
        });

        notifyHubService.notifyAllAdmins({
            title: notificationTitle,
            message: `A new bid of ${formattedAmount} was placed on auction ${machinery?.title ?? "Untitled Auction"}`,
            moduleType: "Bid",
            moduleRefId: auction._id,
            senderId: bidder._id,
            click_link: `${ENV.ADMIN_CLIENT_URL}/admin/auctions/${auction._id}`,
        });

        /* ---------------------------------------------------- */
        auctionPublisher.broadcastAuctionUpdate()


        return {
            bid,
            currentBid: amount,
            highestBidder: bidder._id,
            newEndDate: auction.endDate,
            auctionExtended: shouldExtendAuction,
        };

    }

    async updateBid(options: { auctionId: MongoObjectId, bidId: MongoObjectId, userId: MongoObjectId, payload: { amount: any } }) {

        const { bidId, payload, userId, auctionId } = options ?? {}
        const amount = Number(payload?.amount);

        if (!amount || amount <= 0) {
            throw new BadRequestError("Invalid bid amount");
        }
        const [bid, auction] = await Promise.all([
            BidModel.findById(bidId),
            AuctionDetailsModel.findById(auctionId),
        ]);
        // const [auction] = await AuctionDetailsModel.find({
        //     _id: req.params.auctionId,
        // });

        if (!bid) throw new NotFoundError("Bid not found");
        if (!auction) throw new NotFoundError("Auction not found");

        const machinery = await Machinery.findById(auction.machinery);

        if (!machinery) {
            throw new NotFoundError("Associated machinery not found");
        }

        const now = new Date();

        if (auction.status !== "active") {
            throw new BadRequestError("Auction is not active");
        }

        if (now > auction.endDate) {
            throw new BadRequestError("Auction has ended");
        }


        const timeRemaining = auction.endDate.getTime() - now.getTime();

        // 🕒 If less than or equal to 2 minutes left, extend end time
        if (timeRemaining <= 2 * 60 * 1000) {
            auction.endDate = new Date(now.getTime() + 2 * 60 * 1000); // extend by 2 mins
        }




        const minBid = auction.currentBid + auction.bidIncrement;

        if (amount < minBid) {
            throw new BadRequestError(
                `Your bid must be at least ${formatPrice(minBid)}`
            );
        }

        bid.amount = amount;
        await bid.save();


        const highestBid = await BidModel.findOne({ auction: auction._id })
            .sort({ amount: -1 })
            .lean();

        let isNewHighest = false;

        if (highestBid && highestBid.amount !== auction.currentBid) {
            isNewHighest = true;

            auction.currentBid = highestBid.amount;
            auction.highestBidAmount = highestBid.amount;
            auction.highestBidder = highestBid.bidder as any;
        }

        await auction.save();

        /* --------------------------------------------------
     🔔 SEND NOTIFICATIONS (Seller + Admins)
        Only when NEW HIGHEST BID
        -------------------------------------------------- */
        if (isNewHighest) {
            const title = "New Highest Bid Placed";
            const message = `A new highest bid of ${formatPrice(
                amount
            )} has been placed on your auction: ${machinery.title}`;

            const clickLink = `${ENV.CLIENT_URL}/auction/${auction._id}`;

            notifyHubService.notify(["in-app"], {
                inApp: {
                    title,
                    message,
                    recipientId: machinery.seller,
                    moduleType: "Bid",
                    moduleRefId: auction._id,
                    senderId: userId,
                    click_link: clickLink,
                },
            });

            notifyHubService.notifyAllAdmins({
                title,
                message: `A new highest bid of ${formatPrice(
                    amount
                )} was placed on auction: ${machinery.title}`,
                moduleType: "Bid",
                moduleRefId: auction._id,
                senderId: userId,
                click_link: `${ENV.ADMIN_CLIENT_URL}/admin/auctions/${auction._id}`,
            });
        }

        auctionPublisher.broadcastAuctionUpdate()
        // Sanitized response

        return {
            message: "Bid updated successfully",
            bid,
            currentBid: auction.currentBid,
        }
        // res.json({
        //     message: "Bid updated successfully",
        //     bid,
        //     currentBid: auction.currentBid,
        // });

    }

    async getBidList(options: { auctionId: MongoObjectId, queryPayload: any, requestOrigin?: any }) {
        const { auctionId, queryPayload, requestOrigin } = options ?? {}
        const auction = await AuctionDetailsModel.findById(auctionId).select("status endDate");
        const { page = 1, limit = 10, searchTerm = "" } = queryPayload ?? {}

        if (!auction) {
            throw new NotFoundError("Auction not found")

        }

        // Base query
        const query: any = { auction: auction._id };


        // 🔍 If search exists → find users matching search
        if (searchTerm) {
            const term = escapeRegExp(String(searchTerm).trim());

            const matchingUsers = await User.find({
                $or: [
                    { firstName: { $regex: term, $options: "i" } },
                    { lastName: { $regex: term, $options: "i" } },
                    { phone: { $regex: term, $options: "i" } },
                    { email: { $regex: term, $options: "i" } },

                    // 🔥 Full Name Search
                    {
                        $expr: {
                            $regexMatch: {
                                input: { $concat: ["$firstName", " ", "$lastName"] },
                                regex: term,
                                options: "i",
                            },
                        },
                    },
                ],
            }).select("_id");

            query.bidder = { $in: matchingUsers.map((u) => u._id) };
        }


        // Build query with populate
        const queryBuilder = BidModel.find(query)
            .populate({
                path: "bidder",
                select: "firstName lastName phone email",
            })
            .sort({ updatedAt: -1 })
            .lean() as any;

        // 🚀 Paginate
        const result = await getPaginatedResult({
            page,
            limit,
            queryBuilder,
        });
        const activeInvoice = await InvoiceModel.findOne({
            auction: auction._id,
            status: "active"
        })
            .select("status buyer paymentStatus invoiceNumber")
            .populate("buyer", "firstName lastName email phone")
            .lean() ?? null;

        if (requestOrigin === "admin") {
            return {
                data: result?.data ?? [],
                pagination: {
                    totalDocuments: result?.totalCount,
                    page: result?.page,
                    perPage: result?.limit,
                    totalPages: result.totalPages,
                    hasNext: result?.hasMore,
                    hasPrev: null
                },
                meta: {
                    activeInvoice, auction
                }
            }
        }

        return { ...result, activeInvoice, auction };

    }

    async machineryWithUserBids(options: { userId: MongoObjectId, }) {
        const { userId } = options ?? {}

        const bids = await BidModel.aggregate([
            { $match: { bidder: userId } },
            {
                $lookup: {
                    from: "auctiondetails",
                    localField: "auction",
                    foreignField: "_id",
                    as: "auctionDetail",
                },
            },
            {
                $unwind: {
                    path: "$auctionDetail",
                    preserveNullAndEmptyArrays: false,
                },
            },
            {
                $addFields: {
                    isHighestBidder: {
                        $eq: ["$auctionDetail.highestBidder", userId],
                    },
                    machineryId: "$auctionDetail.machinery",
                },
            },
            {
                $addFields: {
                    machineryId: "$auctionDetail.machinery",
                },
            },

            // 🔎 Lookup invoice: find active invoice for this user for this auction
            {
                $lookup: {
                    from: "invoices",
                    let: { auctionId: "$auction", buyerId: userId },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ["$auction", "$$auctionId"] },
                                        { $eq: ["$buyer", "$$buyerId"] },
                                        { $eq: ["$status", "active"] }, // only active invoice
                                    ],
                                },
                            },
                        },
                    ],
                    as: "activeInvoice",
                },
            },
            // 🟢 youHaveWon = invoice exists + return single invoice object
            {
                $addFields: {
                    activeInvoice: {
                        $cond: [
                            { $gt: [{ $size: "$activeInvoice" }, 0] },
                            { $arrayElemAt: ["$activeInvoice", 0] },
                            null
                        ]
                    },

                    invoiceId: {
                        $cond: [
                            { $gt: [{ $size: "$activeInvoice" }, 0] },
                            { $toString: { $arrayElemAt: ["$activeInvoice._id", 0] } },
                            null
                        ]
                    },

                    auctionResultStatus: {
                        $switch: {
                            branches: [
                                {
                                    case: {
                                        $ne: ["$auctionDetail.status", "closed"]
                                    },
                                    then: "in_progress"
                                },
                                {
                                    case: {
                                        $eq: ["$auctionDetail.highestBidder", userId]
                                    },
                                    then: "won"
                                }
                            ],
                            default: "lost"
                        }
                    },

                    auctionInvoiceStatus: {
                        $cond: [
                            {
                                $gt: [{ $size: "$activeInvoice" }, 0]
                            },
                            {
                                $switch: {
                                    branches: [
                                        {
                                            case: {
                                                $eq: [
                                                    { $arrayElemAt: ["$activeInvoice.paymentStatus", 0] },
                                                    "pending"
                                                ]
                                            },
                                            then: "pending"
                                        },
                                        {
                                            case: {
                                                $eq: [
                                                    { $arrayElemAt: ["$activeInvoice.paymentStatus", 0] },
                                                    "under_verification"
                                                ]
                                            },
                                            then: "under_verification"
                                        },
                                        {
                                            case: {
                                                $eq: [
                                                    { $arrayElemAt: ["$activeInvoice.paymentStatus", 0] },
                                                    "paid"
                                                ]
                                            },
                                            then: "paid"
                                        },
                                        {
                                            case: {
                                                $eq: [
                                                    { $arrayElemAt: ["$activeInvoice.paymentStatus", 0] },
                                                    "failed"
                                                ]
                                            },
                                            then: "failed"
                                        }
                                    ],
                                    default: null
                                }
                            },
                            {
                                $cond: [
                                    {
                                        $and: [
                                            {
                                                $eq: [
                                                    "$auctionDetail.highestBidder",
                                                    userId
                                                ]
                                            },
                                            {
                                                $eq: [
                                                    "$auctionDetail.status",
                                                    "closed"
                                                ]
                                            }
                                        ]
                                    },
                                    "waiting_for_admin",
                                    null
                                ]
                            }
                        ]
                    },
                    youHaveWon: { $gt: [{ $size: "$activeInvoice" }, 0] },

                }
            },


            {
                $lookup: {
                    from: "machinery",
                    localField: "machineryId",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $lookup: {
                                from: "files",
                                localField: "thumbnail",
                                foreignField: "_id",
                                as: "thumbnail"
                            }
                        },
                        {
                            $unwind: {
                                path: "$thumbnail",
                                preserveNullAndEmptyArrays: true
                            }
                        }
                    ],
                    as: "machineryDetail",
                },
            },
            {
                $unwind: {
                    path: "$machineryDetail",
                    preserveNullAndEmptyArrays: false,
                },
            },
            { $sort: { updatedAt: -1 } },
        ]);
        return bids.sort();
        // res.status(200).json(bids.sort());

    }
}

export const bidService = new BidService();