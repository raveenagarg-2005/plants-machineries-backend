import { createFileLookupPipeline, createLookupPipeline } from "@/helper/pipeline/pipeline.builder.helper";
import { CompanyProfileModel } from "../../../features/company-profile/models/company.profile.model";
import { IdentityVerificationModel } from "../../../features/user/models/identity/identity.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { NotFoundError } from "@/helper/error-handler/ApiError";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { MACHINERY_MODEL_ENUMS } from "@/features/machinery/models/machinery/machinery.model.enum";
import { getPaginatedResult } from "@/utils/getPaginatedResult";

class CompanyProfileService {

    //for seller only
    async getMyCompanyProfile(options: { sellerId: MongoObjectId }) {

        const { sellerId } = options ?? {}

        const companyProfile = await CompanyProfileModel
            .findOne({ seller_id: sellerId })
            .populate("companyLogo documentUrl certifications.documentUrl")
            .lean();

        if (!companyProfile) {
            return {
                data: [],
                message: "No company profile found. Please create one to continue."
            }

        }

        const identity = await IdentityVerificationModel.findOne({ user: sellerId }, {
            documentFrontUrl: 1,
            documentBackUrl: 1,
            selfieImage: 1,
            documentType: 1,
            unique_id_no: 1
        })
            .populate("documentFrontUrl documentBackUrl selfieImage")
            .lean();

        const data = {
            ...companyProfile,
            identity
        }
        return {
            data,
            message: "company profile fetched successfully"
        }

    }


    async getAllCompaniesProfileCommon(options: { queryFilter: any, requestOrigin: any }) {
        const { queryFilter, requestOrigin } = options ?? {}
        const {
            page = "1",
            limit = "6",
            industry,
            deals_in,
            country,
            search,
            sortKey,
            sortOrder
        } = queryFilter ?? {}
        const allowedSortFields = ["createdAt", "companyName", "country"];

        let sortField = "createdAt";
        let sortDirection: 1 | -1 = -1;

        if (typeof sortKey === "string" && allowedSortFields.includes(sortKey)) {
            sortField = sortKey;
        }

        if (sortOrder === "asc") {
            sortDirection = 1;
        } else if (sortOrder === "desc") {
            sortDirection = -1;
        }
        const pageNum = Math.max(1, parseInt(page as string));
        const limitNum = Math.max(1, parseInt(limit as string));
        const skip = (pageNum - 1) * limitNum;

        const query: Record<string, any> = {};

        // 🔍 Full-text search on companyName

        if (typeof search === "string") {
            query.companyName = { $regex: new RegExp(search, "i") }
        }

        if (industry) {
            query.specialization = { $in: [industry] };
        }

        if (deals_in) query.deals_in = deals_in;

        if (typeof country === "string" && country) {
            const countryRegex = { $regex: new RegExp(country, "i") };
            query.country = countryRegex
        }

        // query.country = country;
        query.status = "approved";
        // Fetch data and total in parallel


        if (requestOrigin == "admin") {
            const pipeline = [
                { $match: query },

                ...(createLookupPipeline({
                    from: "users",
                    localField: "seller_id",
                    unwind: true,
                    preserveNull: false,
                    pipeline: [
                        {
                            $match: {
                                status: "active"
                            }
                        },
                    ],
                    as: "seller"
                })),
                ...(createFileLookupPipeline({
                    localField: "companyLogo",
                    unwind: true,
                })),
            ];
            return await CompanyProfileModel.paginate(pipeline, {
                page: pageNum,
                perPage: limit,
                sort: { [sortField]: sortDirection }
            })
        }


        const [companies, totalResult] = await Promise.all([
            CompanyProfileModel.aggregate([
                { $match: query },

                ...(createLookupPipeline({
                    from: "users",
                    localField: "seller_id",
                    unwind: true,
                    preserveNull: false,
                    pipeline: [
                        {
                            $match: {
                                status: "active"
                            }
                        },
                    ],
                    as: "seller"
                })),
                ...(createFileLookupPipeline({
                    localField: "companyLogo",
                    unwind: true,
                })),


                { $sort: { createdAt: -1 } },
                { $sort: { [sortField]: sortDirection } },
                { $skip: skip },
                { $limit: limitNum },
            ]),

            CompanyProfileModel.aggregate([
                { $match: query },
                ...(createLookupPipeline({
                    from: "users",
                    localField: "seller_id",
                    unwind: true,
                    preserveNull: false,
                    pipeline: [
                        {
                            $match: {
                                status: "active"
                            }
                        },
                    ],
                    as: "seller"
                })),
                { $count: "total" },
            ]),
        ]);

        const total = totalResult[0]?.total || 0;

        return {
            total,
            currentPage: pageNum,
            totalPages: Math.ceil(total / limitNum),
            companies,
        }

    }



    // Get a single company by seller ID
    async getCompanyByIdWithFilterOptions(options: { companyId: MongoObjectId }) {

        const { companyId } = options ?? {}
        // const companyId = validateObjectId(req.params?.companyId);

        const companyProfile = await CompanyProfileModel
            .findById(companyId)
            .populate("companyLogo documentUrl certifications.documentUrl")

        if (!companyProfile) {
            throw new NotFoundError('Company profile not found.')
        }
        const categorySummary = await Machinery.aggregate(
            [
                {
                    $match: {
                        availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
                        companyProfileId: companyId,
                        allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
                        status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
                        auctionRunningStatus: { $ne: MACHINERY_MODEL_ENUMS.AUCTION_RUNNING_STATUS.CLOSED }
                    }
                },

                // Lookup Category
                {
                    $lookup: {
                        from: "categories",
                        localField: "category",
                        foreignField: "_id",
                        as: "category"
                    }
                },
                { $unwind: "$category" },

                // Lookup SubCategory
                {
                    $lookup: {
                        from: "subcategories",
                        localField: "subCategory",
                        foreignField: "_id",
                        as: "subCategory"
                    }
                },
                { $unwind: "$subCategory" },

                // Group by Category + SubCategory
                {
                    $group: {
                        _id: {
                            categoryId: "$category._id",
                            subCategoryId: "$subCategory._id"
                        },
                        categoryName: { $first: "$category.name" },
                        subCategoryName: { $first: "$subCategory.name" },
                        count: { $sum: 1 }
                    }
                },

                // Group by Category (nest subcategories)
                {
                    $group: {
                        _id: "$_id.categoryId",
                        categoryName: { $first: "$categoryName" },
                        totalCount: { $sum: "$count" },
                        subCategories: {
                            $push: {
                                _id: "$_id.subCategoryId",
                                name: "$subCategoryName",
                                count: "$count"
                            }
                        }
                    }
                },

                // Final shape
                {
                    $project: {
                        _id: 0,
                        categoryId: "$_id",
                        categoryName: 1,
                        totalCount: 1,
                        subCategories: 1
                    }
                }
            ]


        )
        const payload = {
            companyProfile,
            categorySummary
        }

        return payload;
        // return sendApiResponseHelper(res, {
        //     data: payload
        // })


    }






    async getMachineryBySellerId(options: { companyId: MongoObjectId, queryFilter: any }) {
        const { companyId, queryFilter } = options ?? {}

        // const companyId = validateObjectId(req.params.companyId)
        const { limit = "10", page = "1", category, subCategory } = queryFilter ?? {};

        const query: any = {
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
            companyProfileId: companyId,
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            auctionRunningStatus: { $ne: MACHINERY_MODEL_ENUMS.AUCTION_RUNNING_STATUS.CLOSED }
        };

        // Handle category array
        if (category) {
            const categoryArray = Array.isArray(category)
                ? category
                : String(category).split(",");

            query.category = { $in: categoryArray };
        }

        // Handle subCategory array
        if (subCategory) {
            const subCategoryArray = Array.isArray(subCategory)
                ? subCategory
                : String(subCategory).split(",");

            query.subCategory = { $in: subCategoryArray };
        }
        const queryBuilder = Machinery.find(query)
            .select(`thumbnail title location isMakeOfferable isPremium 
                isAuctionAllow price auction kilometers hours
                 runningType condition`)
            .populate('auction thumbnail')
            .sort({ publishedAt: -1 })
            .lean() as any;

        const result = await getPaginatedResult({ page, limit, queryBuilder })

        return result;
        // return sendApiResponseHelper(res, {
        //     data: result,
        //     raw: true

        // })



    }

    async getCompanyMachineryOptions(options: { companyId: MongoObjectId, queryFilter: any }) {
        const { companyId, queryFilter } = options ?? {}

        // const companyId = validateObjectId(req.params.companyId);
        const { limit = "10", page = "1", searchTerm } = queryFilter ?? {};

        const query: any = {
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
            companyProfileId: companyId,
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            auctionRunningStatus: { $ne: MACHINERY_MODEL_ENUMS.AUCTION_RUNNING_STATUS.CLOSED }
        };

        if (searchTerm) {
            query.title = { $regex: searchTerm, $options: "i" };
        }

        const queryBuilder = Machinery.find(query)
            .select("title")
            .sort({ publishedAt: -1 })
            .lean() as any;

        const result = await getPaginatedResult({ page, limit, queryBuilder })

        return result;
        // return sendApiResponseHelper(res, {
        //     data: result,
        //     raw: true

        // })



    }

}

export const companyProfileService = new CompanyProfileService();
