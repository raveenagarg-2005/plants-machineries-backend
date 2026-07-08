import { AuctionDetailsModel } from "../../models/auction/auction.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { NotFoundError } from "@/helper/error-handler/ApiError";
import { IPopulatedMachinery, Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { getPaginatedResult } from "@/utils/getPaginatedResult";
import { InvoiceModel } from "@/features/invoice/models/invoice.model";
import { PipelineStage } from "mongoose";
import { MACHINERY_MODEL_ENUMS } from "@/features/machinery/models/machinery/machinery.model.enum";
import { createMachineryActions } from "@/features/machinery/helpers/machinery.helper";


class AuctionService {

  async getAuctionsList(options: { query: any }) {
    const { query } = options ?? {}

    const { limit = 10,
      page = 1,
      status,
      sortBy = "updatedAt",
      sortOrder = "desc",
      searchTerm = "",
    } = query ?? {};

    // const parsedLimit = Math.min(Number(limit) || 10, 100);
    const parsedPage = Math.max(Number(page) || 1, 1);

    const matchStage: Record<string, any> = {};

    // -------------------------
    // Status Filtering
    // -------------------------
    if (["upcoming", "active", "closed"].includes(status as string)) {
      matchStage.status = status;
      matchStage.approvedByAdmin = "approved";
    }
    else if (["pending", "approved", "rejected"].includes(status as string)) {
      matchStage.approvedByAdmin = status;
    }
    else if (status === "sold") {
      matchStage.isSold = true;
    }
    // -------------------------
    // Base Pipeline (shared)
    // -------------------------
    const basePipeline: PipelineStage[] = [
      { $match: matchStage },

      {
        $lookup: {
          from: "machinery",
          localField: "machinery",
          foreignField: "_id",
          as: "machinery",
          pipeline: [
            {
              $lookup: {
                from: "files",
                localField: "thumbnail",
                foreignField: "_id",
                as: "thumbnail",
              },
            },
            {
              $unwind: {
                path: "$thumbnail",
                preserveNullAndEmptyArrays: true,
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: "$machinery",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          status: {
            $switch: {
              branches: [
                {
                  case: { $eq: ["$approvedByAdmin", "pending"] },
                  then: "pending"
                },
                {
                  case: { $eq: ["$approvedByAdmin", "rejected"] },
                  then: "rejected"
                }
              ],
              default: "$status"
            }
          }
        }
      }
    ];

    // -------------------------
    // Search Filter
    // -------------------------
    if (searchTerm && typeof searchTerm === "string" && searchTerm.trim()) {
      basePipeline.push({
        $match: {
          "machinery.title": {
            $regex: searchTerm.trim(),
            $options: "i",
          },
        },
      });
    }

    // -------------------------
    // Sorting
    // -------------------------
    const allowedSortFields = [
      "createdAt",
      "updatedAt",
      "startDate",
      "endDate",
      "machinery.title",
    ];

    const sortField = allowedSortFields.includes(sortBy as string)
      ? sortBy
      : "updatedAt";

    const sortDirection = sortOrder === "asc" ? 1 : -1;

    const sortStage: { [key: string]: 1 | -1 } =
      sortField === "machinery.title"
        ? { "machinery.title": sortDirection as 1 | -1 }
        : { [sortField as string]: sortDirection as 1 | -1 };


    return await AuctionDetailsModel.paginate(basePipeline,
      {
        page: parsedPage,
        perPage: limit,
        sort: sortStage
      }
    )
    // -------------------------
    // Data Pipeline
    // -------------------------
    // const dataPipeline: PipelineStage[] = [
    //   ...basePipeline,
    //   { $sort: sortStage },
    //   { $skip: skip },
    //   { $limit: parsedLimit },
    // ];

    // -------------------------
    // Count Pipeline
    // -------------------------
    // const countPipeline: PipelineStage[] = [
    //   ...basePipeline,
    //   { $count: "total" },
    // ];

    // const [auctions, totalCountResult] = await Promise.all([
    //   AuctionDetailsModel.aggregate(dataPipeline),
    //   AuctionDetailsModel.aggregate(countPipeline),
    // ]);
    // 
    // const totalDocCount = totalCountResult?.[0]?.total || 0;
    // console.log("hello")
    // return {
    //   auctions,
    //   totalDocCount,
    //   page: parsedPage,
    //   limit: parsedLimit,
    //   pages: Math.ceil(totalDocCount / parsedLimit),
    // }


  }

  async getAuctionById(options: { auctionId: MongoObjectId, }) {
    const { auctionId } = options ?? {}

    const auction = await AuctionDetailsModel
      .findById(auctionId)
      .populate("machinery", "title description viewCount thumbnail status")
      .populate(
        "seller_id",
        "firstName lastName profile_img isVerified companyName",
      )
      .lean<{ _id: MongoObjectId, machinery: IPopulatedMachinery }>();
    const invoice = await InvoiceModel
      .findOne({ auction: auction?._id })
      .populate("buyer", "firstName lastName")
      .sort({ createdAt: -1 })
    // .select("paymentStatus status")

    if (!auction) {
      throw new NotFoundError("Auction not found")

    }
    return { ...auction, invoice }

  }

  async getAuctionEligibleMachineries(options: {
    query: any,
    userId: MongoObjectId
  }) {
    const { query, userId } = options ?? {}

    const { limit = 10, page = 1 } = query
    const queryBuilder = Machinery.find({
      availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
      status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
      allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
      listings: MACHINERY_MODEL_ENUMS.LISTINGS.BUY_NOW,
      auction: null,
      seller: userId
    })
      .sort({ updatedAt: -1 })
      .select("title");

    const result = await getPaginatedResult({ page, limit, queryBuilder });

    return result;
  }



  async getSellerAuctionsList(options: { userId: MongoObjectId, queryPayload: any }) {
    const { queryPayload = {}, userId } = options ?? {}
    const { limit = 10,
      page = 1,
      skip,
      lastId,
      filter,
      subFilter,
    } = queryPayload


    const parsedLimit = Math.min(Number(limit) || 10, 100);
    const query: any = {
      seller_id: userId
    };

    if (filter) {
      query.approvedByAdmin = filter
    }
    // Filter status if valid
    if (["upcoming", "active", "closed"].includes(subFilter as string)) {
      query.status = subFilter;
    }


    // Cursor-based Pagination
    if (lastId) {
      query._id = { $lt: lastId }; // Assuming descending order
    }


    let auctionsQuery = AuctionDetailsModel.find(query)
      .populate({
        path: "seller_id",
        select: "firstName lastName profile_img isVerified companyName",
      })
      .populate<{ machinery: IPopulatedMachinery }>({
        path: "machinery",
        select: `
        title
        description
        viewCount
        images
        location
        modelYear
        thumbnail

        status
        availability
        allowForListingStatus
        isMakeOfferable
        isAuctionAllow
        isPremium
        auction
        auctionApprovalStatus
        auctionRunningStatus
    `,
        populate: {
          path: "thumbnail",
          select: "path fileMeta",
        },
      })
      .sort({ updatedAt: -1 });

    // Page-based Pagination
    if (!lastId && !skip) {
      const parsedPage = Math.max(Number(page) || 1, 1);
      const offset = (parsedPage - 1) * parsedLimit;
      auctionsQuery = auctionsQuery.skip(offset).limit(parsedLimit);

      const total = await AuctionDetailsModel.countDocuments(query);
      const auctions = await auctionsQuery.exec();

      return {
        type: "page-based",
        totalDocuments: total,
        totalPages: Math.ceil(total / parsedLimit),
        currentPage: parsedPage,
        limit: parsedLimit,
        data: auctions.map((auction) => {
          const a = auction.toObject?.() ?? auction;

          return {
            ...a,
            actions: createMachineryActions({
              role: "seller",
              machinery: a.machinery,
            }),
          };
        }),
      };
    }

    // Offset-based Pagination
    if (!lastId && skip) {
      const parsedSkip = Math.max(Number(skip) || 0, 0);
      const auctions = await auctionsQuery
        .skip(parsedSkip)
        .limit(parsedLimit)
        .exec();

      return {
        type: "offset-based",
        skip: parsedSkip,
        limit: parsedLimit,
        data: auctions.map((auction) => {
          const a = auction.toObject?.() ?? auction;

          return {
            ...a,
            actions: createMachineryActions({
              role: "seller",
              machinery: a.machinery,
            }),
          };
        }),
      };

    }

    // Cursor-based Pagination
    if (lastId) {
      const auctions = await auctionsQuery.limit(parsedLimit).exec();

      return {
        type: "cursor-based",
        nextCursor:
          auctions.length > 0 ? auctions[auctions.length - 1]._id : null,
        limit: parsedLimit,
        data: auctions.map((auction) => {
          const a = auction.toObject?.() ?? auction;

          return {
            ...a,
            actions: createMachineryActions({
              role: "seller",
              machinery: a.machinery,
            }),
          };
        }),
      };
    }

  }



}

export const auctionService = new AuctionService();
