import { ApiError } from "../../../helper/error-handler/ApiError";
import { IBaseMachinery, IPopulatedMachinery, Machinery } from "../models/machinery/machinery.model";
import { MACHINERY_MODEL_ENUMS } from "../models/machinery/machinery.model.enum";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { AuctionDetailsModel } from "../../auction/models/auction/auction.model";
import { FilterQuery, PipelineStage } from "mongoose";
import { createLookupPipeline, createFileLookupPipeline } from "../../../helper/pipeline/pipeline.builder.helper";
import { MachineryUpdateModel } from "../models/machinery-update/machinery.update.model";
import { User } from "@/features/user/models/user/user.model";
import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";
import { IInternalPaginationMeta } from "@/features/pagination/types/pagination.types";
import { createMachineryActions } from "../helpers/machinery.helper";
import { machineryQueryBuilderService } from "./machinery.query-builder.service";



class MachineryServiceClass {
    private get currentDate() {
        return new Date();
    }
    //buyer services

    async getMachineries(userId: MongoObjectId, queryFilter: Record<string, any>) {
        const {
            page = "1",
            limit = "10",
            sort = "latest",
        } = queryFilter;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const base = await machineryQueryBuilderService.buildQuery(queryFilter);
        const sortOptions = machineryQueryBuilderService.buildSortOptions(sort);
        const query = {
            ...base,
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
            visibility: MACHINERY_MODEL_ENUMS.VISIBILITY.PUBLISHED,
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            auctionRunningStatus: { $ne: AUCTION_MODEL_ENUMS.STATUS.CLOSED },
        }

        const [machinery, totalResult] = await Promise.all([
            Machinery.aggregate([
                { $match: query },

                ...(createLookupPipeline({
                    from: "users",
                    localField: "seller",
                    unwind: true,
                    preserveNull: false,
                    pipeline: [{
                        $match: { status: "active" }
                    }]
                })),
                ...(createLookupPipeline({
                    from: "categories",
                    localField: "category",
                    unwind: false,
                })),
                ...(createLookupPipeline({
                    from: "subcategories",
                    localField: "subCategory",
                    unwind: false,
                    as: "subCategory"
                })),

                ...(createLookupPipeline({
                    from: "brands",
                    localField: "brand",
                    unwind: false,
                })),
                ...(createLookupPipeline({
                    from: "auctiondetails",
                    localField: "auction",
                    unwind: true,
                })),
                ...(createFileLookupPipeline({
                    localField: "thumbnail",
                    unwind: true
                })),
                ...(createLookupPipeline({
                    from: "wishlists",
                    localField: "_id",
                    foreignField: "machinery",
                    as: "wishlist",
                    unwind: false,
                    pipeline: [
                        { $match: { user: userId } }
                    ]
                })),
                {
                    $addFields: {
                        wishlist: { $gt: [{ $size: "$wishlist" }, 0] },
                    }
                },
                {
                    $sort: {
                        ...sortOptions,
                        "auction.startDate": 1,
                        publishedAt: -1
                    }
                },
                { $skip: skip },
                { $limit: parseInt(limit) },
            ]),

            Machinery.aggregate([
                { $match: query },
                ...(createLookupPipeline({
                    from: "users",
                    localField: "seller",
                    unwind: true,
                    preserveNull: false,
                    pipeline: [{
                        $match: { status: "active" }
                    }]
                })),

                { $count: "total" },
            ]),


        ]);

        const total = totalResult[0]?.total || 0;

        return {
            status: "success",
            data: machinery,
            totalCount: total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
        }


    }

    async getAuctionsWithMachineryDetails(queryFilter: Record<string, any>) {
        const {
            page = "1",
            limit = "10",
            sortKey = "createdAt",
            sortOrder = "desc",
            searchTerm,
            // status,
            // auctionType,
            // approvedByAdmin,
            // isSold,
            // seller_id,
        } = queryFilter;

        const pageNum = Number(page);
        const limitNum = Number(limit);
        const skip = (pageNum - 1) * limitNum;
        const sortStage: any = { [sortKey]: sortOrder === "asc" ? 1 : -1 };
        // const matchStage: any = {};

        const matchStage: any = {
            // ...base,
            // ApprovedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED,

            approvedByAdmin: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED,
            // allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            status: { $ne: AUCTION_MODEL_ENUMS.STATUS.CLOSED },

        }

        // if (status && status !== "all") matchStage.status = status;
        // if (auctionType && auctionType !== "all")
        //     matchStage.auctionType = auctionType;
        // if (approvedByAdmin && approvedByAdmin !== "all")
        //     matchStage.approvedByAdmin = approvedByAdmin;
        // if (isSold && isSold !== "all") matchStage.isSold = isSold === "true";
        // if (seller_id)
        //     matchStage.seller_id = validateObjectId(seller_id);

        // console.log({ matchStage })
        const pipeline: PipelineStage[] = [
            { $match: matchStage },

            // Populate machinery
            ...(createLookupPipeline({
                from: "machinery",
                localField: "machinery",
                foreignField: "_id",
                unwind: true,
                pipeline: [
                    ... (createFileLookupPipeline({
                        localField: "thumbnail",
                        unwind: true
                    }))
                ]
            })),
            // Populate seller_id
            ...(createLookupPipeline({
                from: "users",
                localField: "seller_id",
                unwind: true,
                pipeline: [
                    {
                        $project: {
                            firstName: 1,
                            lastName: 1,
                            email: 1,
                            phone: 1,
                            address: 1,
                            role: 1,
                            userType: 1,
                        }
                    }
                ]
            })),

            // Populate highestBidder
            ...(createLookupPipeline({
                from: "users",
                localField: "highestBidder",
                unwind: true,
                pipeline: [
                    {
                        $project: {
                            firstName: 1,
                            lastName: 1,
                            email: 1,
                            phone: 1,
                            address: 1,
                            role: 1,
                            userType: 1,
                        }
                    }
                ]

            })),
            // Populate bid_winner_buyer
            ...(createLookupPipeline({
                from: "users",
                localField: "bid_winner_buyer",
                unwind: true,
                pipeline: [
                    {
                        $project: {
                            firstName: 1,
                            lastName: 1,
                            email: 1,
                            phone: 1,
                            address: 1,
                            role: 1,
                            userType: 1,
                        }
                    }
                ]

            })),
            // Populate bids
            ...(createLookupPipeline({
                from: "bids",
                localField: "bids",
                unwind: false,
            })),


        ];

        // Add search stage
        if (searchTerm) {
            const regex = new RegExp(searchTerm, "i");
            pipeline.push({
                $match: {
                    $or: [
                        { rejectReason: regex },
                        { status: regex },
                        { approvedByAdmin: regex },
                        { "machinery.title": regex },
                        { "machinery.description": regex },
                        { "seller_id.fullName": regex },
                    ],
                },
            });
        }

        // Count stage
        const countPipeline = [...pipeline, { $count: "total" }];
        const totalCountResult = await AuctionDetailsModel.aggregate(countPipeline);
        const totalCount = totalCountResult[0]?.total || 0;


        // // Pagination and sorting
        // pipeline.push({
        //     $sort: {

        //     }
        // });
        pipeline.push({
            $sort: {
                startDate: 1,
                // auctionStatusOrder: 1,
                ...sortStage
            }
        });
        pipeline.push({ $skip: skip });
        pipeline.push({ $limit: limitNum });

        const auctions = await AuctionDetailsModel.aggregate(pipeline);

        return {
            status: "success",
            data: auctions,
            totalCount,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(totalCount / limitNum),
        }

    }

    async getMachineryById(
        options: { machineryId: MongoObjectId, bidderId: MongoObjectId, }
    ) {
        const { bidderId, machineryId } = options
        const [machineryData] = await Machinery.aggregate<IPopulatedMachinery>([
            {
                $match: {
                    _id: machineryId, status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
                    visibility: MACHINERY_MODEL_ENUMS.VISIBILITY.PUBLISHED
                }
            },
            ...(createLookupPipeline({ from: "categories", localField: "category", unwind: true })),

            ...(createFileLookupPipeline({ localField: "thumbnail", unwind: true })),
            ...(createFileLookupPipeline({ localField: "images", unwind: false })),


            // Populate subCategory
            ...(createLookupPipeline({ from: "subcategories", localField: "subCategory", unwind: true })),
            ...(createLookupPipeline({ from: "brands", localField: "brand", unwind: true })),

            ...(createLookupPipeline({ from: "auctiondetails", localField: "auction", unwind: true })),


            ...(createLookupPipeline({
                from: "companyprofiles",
                localField: "companyProfileId",
                as: "companyProfile",
                unwind: true,
                pipeline: [
                    ...(createFileLookupPipeline({
                        localField: "companyLogo",
                        unwind: true
                    }))
                ]
            })),
            ...(createLookupPipeline({
                from: "users",
                localField: "seller",
                unwind: true,
                pipeline: [
                    ...(createFileLookupPipeline({
                        localField: "profile_img",
                        unwind: true
                    })),
                    {
                        $project: {
                            firstName: 1,
                            lastName: 1,
                            email: 1,
                            phone: 1,
                            address: 1,
                            role: 1,
                            userType: 1,
                        }
                    }
                ]
            })),

            // Count seller's machinery
            {
                $lookup: {
                    from: "machineries",
                    let: { sellerId: "$seller._id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$seller", "$$sellerId"] } } },
                        { $count: "count" },
                    ],
                    as: "sellerMachineryCount",
                },
            },
            {
                $addFields: {
                    sellerMachineryCount: {
                        $ifNull: [
                            { $arrayElemAt: ["$sellerMachineryCount.count", 0] },
                            0,
                        ],
                    },
                },
            },


            // ✅ Wishlist check if userId provided
            ...(bidderId
                ? [
                    {
                        $lookup: {
                            from: "wishlists",
                            let: {
                                userId: bidderId,
                                machineryId: "$_id",
                            },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $and: [
                                                { $eq: ["$user", "$$userId"] },
                                                { $eq: ["$machinery", "$$machineryId"] },
                                            ],
                                        },
                                    },
                                },
                            ],
                            as: "isWishlistedDoc",
                        },
                    },
                    {
                        $addFields: {
                            isWishlisted: {
                                $cond: [
                                    { $gt: [{ $size: "$isWishlistedDoc" }, 0] },
                                    true,
                                    false,
                                ],
                            },
                        },
                    },
                    {
                        $project: {
                            isWishlistedDoc: 0,
                        },
                    },
                ]
                : [{ $addFields: { isWishlisted: null } }]),

            ...(bidderId
                ? [
                    {
                        $lookup: {
                            from: "bids",
                            let: {
                                auctionId: "$auction._id",
                                bidderId: bidderId,
                            },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $and: [
                                                { $eq: ["$auction", "$$auctionId"] },
                                                { $eq: ["$bidder", "$$bidderId"] },
                                            ],
                                        },
                                    },
                                },
                                { $sort: { createdAt: -1 as 1 | -1 } }, // Get the latest bid first
                                { $limit: 1 },
                            ],
                            as: "bidDetail", // Only one bid in the array
                        },
                    },
                    {
                        $addFields: {
                            bidDetail: { $arrayElemAt: ["$bidDetail", 0] }, // Convert array to object
                            isBidder: {
                                $cond: [{ $gt: [{ $size: "$bidDetail" }, 0] }, true, false],
                            },
                        },
                    },
                ]
                : [
                    {
                        $addFields: {
                            bidDetail: null,
                            isBidder: null,
                        },
                    },
                ]),
            {
                $project: {
                    "seller.password": 0,
                    "seller.resetPasswordToken": 0,
                    "seller.resetPasswordExpire": 0,
                    "seller.__v": 0,
                },
            },
        ]);

        if (!machineryData) {
            throw new ApiError(404, "Machinery not found")
        }

        await Machinery.updateOne({ _id: machineryId }, { $inc: { viewCount: 1 } });

        const actions = createMachineryActions({
            machinery: machineryData,
            role: "buyer"
        })

        return { ...machineryData, actions }
    }


    //seller services
    async getSellerMachineries(options: { sellerUserId: MongoObjectId, query: Record<string, string> }) {
        // const sellerId = req.user._id
        const { sellerUserId, query } = options ?? {}
        const {
            page = "1",
            limit = "10",
            sort,
            filter: queryType,
            subFilter,
        } = query;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const queryFilter = await machineryQueryBuilderService.buildQuery({
            ...query,
            queryType: queryType === "auction" ? "pending_auction" : queryType
        });
        const sortOptions = machineryQueryBuilderService.buildSortOptions(sort);
        const queryForShowFilter = await machineryQueryBuilderService.buildQuery({
            seller: sellerUserId,
            price: { $gte: 0, $lte: 9007199254740991 },
        });
        const extendedQuery: any = {
            ...(queryType !== "all" ? queryFilter : {}),
            seller: sellerUserId,
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
            listings: { $ne: MACHINERY_MODEL_ENUMS.LISTINGS.AUCTION },
            isAuctionAllow: false,
        }
        if (subFilter && subFilter != "all") {
            if (subFilter === MACHINERY_MODEL_ENUMS.STATUS.SUSPENDED) {
                extendedQuery.status = subFilter;
                extendedQuery.allowForListingStatus = MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED;

            }
            else if (subFilter == MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED) {
                extendedQuery.allowForListingStatus = subFilter;
                extendedQuery.status = MACHINERY_MODEL_ENUMS.STATUS.ACTIVE;
            }
            else {
                extendedQuery.allowForListingStatus = subFilter;
            }

        }


        const [machinery, total, lowPriceDoc, highPriceDoc, isShowFilter] =
            await Promise.all([
                Machinery.find(extendedQuery)
                    .sort({ sellerLastEditedAt: -1, })
                    .populate(
                        "category subCategory auction brand seller thumbnail images",
                    )
                    .skip(skip)
                    .limit(parseInt(limit))
                    .sort(sortOptions)
                    .lean<IPopulatedMachinery[]>(),
                Machinery.countDocuments(extendedQuery),
                Machinery.findOne(extendedQuery).sort({ price: 1 }).select("price"),
                Machinery.findOne(extendedQuery).sort({ price: -1 }).select("price"),
                Machinery.countDocuments(queryForShowFilter, { limit: 2 }).then(
                    (count) => count > 1,
                ),
            ]);

        const lowPrice = lowPriceDoc?.price || 0;
        const highPrice = highPriceDoc?.price || 0;

        const machineries = machinery.map((machinery) => ({
            ...machinery,
            actions: createMachineryActions({
                machinery,
                role: "seller",
            }),
        }));

        return {
            status: "success",
            data: machineries,
            totalCount: total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            lowPrice,
            highPrice,
            isShowFilter,
        }

    }


    async getSellerSoldMachineries(options: {
        sellerUserId: MongoObjectId,
        query: Record<string, string>
        paginationMeta: IInternalPaginationMeta
    }) {
        const { sellerUserId, query, paginationMeta } = options ?? {}
        const {
            filter,
        } = query;

        const { page, limit } = paginationMeta ?? {}

        const extendedQuery: FilterQuery<IBaseMachinery> = {
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            seller: sellerUserId,
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.SOLD,
        }


        if (filter != "all") {
            extendedQuery.listings = filter

        }

        const pipeline = [
            {
                $match: extendedQuery
            },
            ...(createLookupPipeline({
                from: "categories",
                localField: "category",
                unwind: true
            })),
            ...(createLookupPipeline({
                from: "subcategories",
                localField: "subCategory",
                unwind: true
            })),
            ...(createLookupPipeline({
                from: "users",
                localField: "seller",
                unwind: true
            })),

            ...(createLookupPipeline({
                from: "auctiondetails",
                localField: "auction",
                unwind: true
            })),
            ...(createLookupPipeline({
                from: "brands",
                localField: "brand",
                unwind: true
            })),
            ...(createFileLookupPipeline({
                localField: "thumbnail",
                unwind: true
            })),


        ]

        const result = await Machinery.paginate(pipeline, {
            page,
            perPage: limit,
            sort: { sellerLastEditedAt: -1, }
        })


        return result

    }

    //seller or admin
    async getMachineryByIdForSellerAndAdmin(options: { userId: MongoObjectId, machineryId: MongoObjectId }) {
        const { machineryId, userId } = options ?? {};
        const user = await User.findById(userId).select("role");
        if (!user) {
            throw new ApiError(403, "No user found unable proccess this request");
        }
        const filter: FilterQuery<IBaseMachinery> = {
            _id: machineryId
        };
        if (user.role === "seller") {
            filter.seller = userId
        }
        const machinery = await Machinery.findOne(filter)
            .populate("category", "name")
            .populate("thumbnail", "path fileMeta")
            .populate("images", "path fileMeta")
            .populate("auction")
            .populate("subCategory", "name")
            .populate("brand")
            .populate({ path: "seller", select: "firstName lastName email phone isVerified" })
            .lean<IPopulatedMachinery>();

        if (!machinery) {
            throw new ApiError(404, "Machinery not found");
        }

        const hasUpdateRequestLog = await MachineryUpdateModel.exists({ machineryId })
        const actions = createMachineryActions({
            hasUpdateLogs: Boolean(hasUpdateRequestLog),
            machinery: machinery,
            role: "seller"
        })
        const result: Record<string, any> = {
            ...machinery,
            actions,
            hasUpdateRequestLog: Boolean(hasUpdateRequestLog),
        }

        return result;

    }


    //admin
    async getMachineriesForAdmin(options: { query: any }) {
        const { query } = options ?? {}

        const {
            page = "1",
            limit = "10",
            status = "all",
            sortKey = "createdAt",
            sortOrder = "desc",
            search = "",
            sellingWayType = ""
        } = query as Record<string, string>;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const sortOptions = {
            [sortKey || 'createdAt']: sortOrder === "asc" ? 1 : -1,
        };

        const baseMatch: any = {
            listings: { $ne: MACHINERY_MODEL_ENUMS.LISTINGS.AUCTION },
            auctionApprovalStatus: { $ne: AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED }

        };
        if (status !== "all") {
            baseMatch.allowForListingStatus = status;
        }
        if (sellingWayType !== "") {
            baseMatch.listings = sellingWayType;
        }
        // Initial pipeline setup
        const pipeline: PipelineStage[] = [
            { $match: baseMatch },
            {
                $lookup: {
                    from: "categories",
                    localField: "category",
                    foreignField: "_id",
                    as: "category",
                },
            },
            { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "subcategories",
                    localField: "subCategory",
                    foreignField: "_id",
                    as: "subCategory",
                },
            },
            { $unwind: { path: "$subCategory", preserveNullAndEmptyArrays: true } },

            {
                $lookup: {
                    from: "files",
                    localField: "thumbnail",
                    foreignField: "_id",
                    as: "thumbnail",
                },
            },
            { $unwind: { path: "$thumbnail", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "brands",
                    localField: "brand",
                    foreignField: "_id",
                    as: "brand",
                },
            },
            { $unwind: { path: "$brand", preserveNullAndEmptyArrays: true } },
            ...(createLookupPipeline({
                from: "auctiondetails",
                localField: "auction",
                unwind: true,
                lookupProject: {
                    status: 1,
                    approvedByAdmin: 1
                }
            }))
        ];

        // Search Stage
        if (search.trim()) {
            const searchRegex = new RegExp(search.trim(), "i");

            pipeline.push({
                $match: {
                    $or: [
                        { title: { $regex: searchRegex } },
                        { location: { $regex: searchRegex } },
                        { modelNo: { $regex: searchRegex } },
                        { modelYear: { $regex: searchRegex } },
                        { "category.name": { $regex: searchRegex } },
                        { "brand.name": { $regex: searchRegex } },
                    ],
                },
            });
        }

        const result = Machinery.paginate(pipeline, {
            page: pageNum,
            perPage: limitNum,
            sort: sortOptions as Record<string, 1 | -1>
        })
        return result;


    }

}


export const machineryService = new MachineryServiceClass()





