import { MACHINERY_MODEL_ENUMS } from "@/features/machinery/models/machinery/machinery.model.enum";
import { User } from "../../../features/user/models/user/user.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";

class DashboardAnayticService {


    async getDashboardStatsForUser(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}
        // const userId = new mongoose.Types.ObjectId(req.user?.id);

        const result = await User.aggregate([
            { $match: { _id: userId } },
            {
                $lookup: {
                    from: "machinery",
                    let: { sellerId: userId },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$seller", "$$sellerId"] },
                            },
                        },
                        {
                            $group: {
                                _id: null,
                                totalMachineries: { $sum: 1 },
                                approved: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$allowForListingStatus", "approved"] },
                                            1,
                                            0,
                                        ],
                                    },
                                },
                                pending: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$allowForListingStatus", "pending"] },
                                            1,
                                            0,
                                        ],
                                    },
                                },
                                inactive: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$status", MACHINERY_MODEL_ENUMS.STATUS.SUSPENDED] },
                                            1,
                                            0,
                                        ],
                                    },
                                },
                                rejected: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$allowForListingStatus", "rejected"] },
                                            1,
                                            0,
                                        ],
                                    },
                                },
                            },
                        },
                    ],
                    as: "machineryStats",
                },
            },
            {
                $lookup: {
                    from: "auctiondetails",
                    let: { sellerId: userId },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$seller_id", "$$sellerId"] },
                            },
                        },
                        {
                            $group: {
                                _id: null,
                                totalAuctions: { $sum: 1 },
                                approved: {
                                    $sum: {
                                        $cond: [{ $eq: ["$approvedByAdmin", "approved"] }, 1, 0],
                                    },
                                },
                                pending: {
                                    $sum: {
                                        $cond: [{ $eq: ["$approvedByAdmin", "pending"] }, 1, 0],
                                    },
                                },
                                rejected: {
                                    $sum: {
                                        $cond: [{ $eq: ["$approvedByAdmin", "rejected"] }, 1, 0],
                                    },
                                },
                                upcoming: {
                                    $sum: {
                                        $cond: [{ $eq: ["$status", "upcoming"] }, 1, 0],
                                    },
                                },
                                active: {
                                    $sum: {
                                        $cond: [{ $eq: ["$status", "active"] }, 1, 0],
                                    },
                                },
                                closed: {
                                    $sum: {
                                        $cond: [{ $eq: ["$status", "closed"] }, 1, 0],
                                    },
                                },
                                isSold: {
                                    $sum: {
                                        $cond: [{ $eq: ["$isSold", true] }, 1, 0],
                                    },
                                },
                            },
                        },
                    ],
                    as: "auctionStats",
                },
            },
            {
                $addFields: {
                    machineryStats: { $first: "$machineryStats" },
                    auctionStats: { $first: "$auctionStats" },
                },
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    email: 1,
                    role: 1,
                    machineryStats: 1,
                    auctionStats: 1,
                },
            },
        ]);

        return result[0];
        // res.status(200).json({
        //     status: "success",
        //     data: result[0],
        // });

    }



    async getDashboardStatsForAdmin() {

        const [result] = await User.aggregate([
            {
                $match: {
                    role: { $ne: "admin" },
                },
            },
            {
                $lookup: {
                    from: "identityverifications",
                    localField: "_id",
                    foreignField: "user",
                    as: "verification",
                },
            },
            {
                $addFields: {
                    isVerified: {
                        $cond: [
                            {
                                $gt: [
                                    {
                                        $size: {
                                            $filter: {
                                                input: "$verification",
                                                as: "v",
                                                cond: { $eq: ["$$v.status", "approved"] },
                                            },
                                        },
                                    },
                                    0,
                                ],
                            },
                            true,
                            false,
                        ],
                    },
                },
            },
            {
                $facet: {
                    userStats: [
                        {
                            $group: {
                                _id: null,
                                totalUsers: { $sum: 1 },
                                verifiedUsers: {
                                    $sum: { $cond: [{ $eq: ["$isVerified", true] }, 1, 0] },
                                },
                                totalSellers: {
                                    $sum: { $cond: [{ $eq: ["$role", "seller"] }, 1, 0] },
                                },
                                totalBuyers: {
                                    $sum: { $cond: [{ $eq: ["$role", "buyer"] }, 1, 0] },
                                },
                            },
                        },
                    ],

                    machineryStats: [
                        {
                            $lookup: {
                                from: "machinery",
                                pipeline: [
                                    {
                                        $group: {
                                            _id: null,
                                            totalMachineries: { $sum: 1 },
                                            activeMachineries: {
                                                $sum: {
                                                    $cond: [
                                                        {
                                                            $and: [
                                                                { $eq: ["$allowForListingStatus", MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED] },
                                                                { $eq: ["$status", MACHINERY_MODEL_ENUMS.STATUS.ACTIVE] },
                                                            ],
                                                        },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            inactiveMachineries: {
                                                $sum: {
                                                    $cond: [
                                                        { $eq: ["$status", MACHINERY_MODEL_ENUMS.STATUS.SUSPENDED] },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            pendingMachineries: {
                                                $sum: {
                                                    $cond: [
                                                        { $eq: ["$allowForListingStatus", "pending"] },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            rejectMachineries: {
                                                $sum: {
                                                    $cond: [
                                                        { $eq: ["$allowForListingStatus", "rejected"] },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                        },
                                    },
                                ],
                                as: "machineryStats",
                            },
                        },
                        { $unwind: "$machineryStats" },
                        {
                            $replaceRoot: {
                                newRoot: "$machineryStats",
                            },
                        },
                    ],

                    auctionStats: [
                        {
                            $lookup: {
                                from: "auctiondetails",
                                pipeline: [
                                    {
                                        $group: {
                                            _id: null,
                                            totalAuctions: { $sum: 1 },
                                            activeAuctions: {
                                                $sum: {
                                                    $cond: [
                                                        {
                                                            $and: [
                                                                { $eq: ["$status", AUCTION_MODEL_ENUMS.STATUS.ACTIVE] },
                                                                { $eq: ["$approvedByAdmin", AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED] },
                                                            ],
                                                        },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            rejectedAuctions: {
                                                $sum: {
                                                    $cond: [
                                                        { $eq: ["$approvedByAdmin", "rejected"] },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            pendingAuctions: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$approvedByAdmin", "pending"] }, 1, 0],
                                                },
                                            },
                                            approvedAuctions: {
                                                $sum: {
                                                    $cond: [
                                                        { $eq: ["$approvedByAdmin", "approved"] },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                            soldAuctions: {
                                                $sum: {
                                                    $cond: [
                                                        {
                                                            $and: [
                                                                { $eq: ["$status", AUCTION_MODEL_ENUMS.STATUS.CLOSED] },
                                                                { $eq: ["$isSold", true] },
                                                            ],
                                                        },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },

                                            upcomingAuctions: {
                                                $sum: {
                                                    $cond: [
                                                        {
                                                            $and: [
                                                                { $eq: ["$status", AUCTION_MODEL_ENUMS.STATUS.UPCOMING] },
                                                                { $eq: ["$approvedByAdmin", AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED] },
                                                            ],
                                                        },
                                                        1,
                                                        0,
                                                    ],
                                                },
                                            },
                                        },
                                    },
                                ],
                                as: "auctionStats",
                            },
                        },
                        { $unwind: "$auctionStats" },
                        {
                            $replaceRoot: {
                                newRoot: "$auctionStats",
                            },
                        },
                    ],

                    bidStats: [
                        {
                            $lookup: {
                                from: "bids",
                                pipeline: [
                                    {
                                        $group: {
                                            _id: null,
                                            totalBids: { $sum: 1 },
                                            totalBidAmount: { $sum: "$amount" },
                                            highestBid: { $max: "$amount" },
                                        },
                                    },
                                ],
                                as: "bidStats",
                            },
                        },
                        { $unwind: "$bidStats" },
                        {
                            $replaceRoot: {
                                newRoot: "$bidStats",
                            },
                        },
                    ],
                    becomeSellersStats: [
                        {
                            $lookup: {
                                from: "companyprofiles",
                                pipeline: [
                                    {
                                        $group: {
                                            _id: null,
                                            totalBecomeSellers: { $sum: 1 },
                                            totalPendingBecomeSeller: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$status", "pending"] }, 1, 0],
                                                },
                                            },
                                            totalApprovedBecomeSeller: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$status", "approved"] }, 1, 0],
                                                },
                                            },
                                            totalRejectedBecomeSeller: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$status", "rejected"] }, 1, 0],
                                                },
                                            },
                                        },
                                    },
                                ],
                                as: "becomeSellersStats",
                            },
                        },
                        { $unwind: "$becomeSellersStats" },
                        {
                            $replaceRoot: {
                                newRoot: "$becomeSellersStats",
                            },
                        },
                    ],
                    depositStats: [
                        {
                            $lookup: {
                                from: "deposits",
                                pipeline: [
                                    {
                                        $group: {
                                            _id: null,
                                            totalDeposits: { $sum: 1 },
                                            totalAmount: { $sum: "$amount" },

                                            pendingCount: {
                                                $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
                                            },
                                            confirmedCount: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0],
                                                },
                                            },
                                            verifiedCount: {
                                                $sum: { $cond: [{ $eq: ["$status", "verified"] }, 1, 0] },
                                            },
                                            rejectedCount: {
                                                $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
                                            },
                                            refundedCount: {
                                                $sum: { $cond: [{ $eq: ["$status", "refunded"] }, 1, 0] },
                                            },

                                            cardCount: {
                                                $sum: { $cond: [{ $eq: ["$method", "card"] }, 1, 0] },
                                            },
                                            paypalCount: {
                                                $sum: { $cond: [{ $eq: ["$method", "paypal"] }, 1, 0] },
                                            },
                                            bankTransferCount: {
                                                $sum: {
                                                    $cond: [{ $eq: ["$method", "bank_transfer"] }, 1, 0],
                                                },
                                            },
                                        },
                                    },
                                ],
                                as: "depositStats",
                            },
                        },
                        { $unwind: "$depositStats" },
                        {
                            $replaceRoot: {
                                newRoot: "$depositStats",
                            },
                        },
                    ],
                },
            },
            {
                $project: {
                    userStats: { $arrayElemAt: ["$userStats", 0] },
                    machineryStats: { $arrayElemAt: ["$machineryStats", 0] },
                    auctionStats: { $arrayElemAt: ["$auctionStats", 0] },
                    bidStats: { $arrayElemAt: ["$bidStats", 0] },
                    becomeSellersStats: { $arrayElemAt: ["$becomeSellersStats", 0] },
                    depositStats: { $arrayElemAt: ["$depositStats", 0] },
                },
            },
        ]);

        return result;
    };
}

export const dashboardAnayticService = new DashboardAnayticService();
