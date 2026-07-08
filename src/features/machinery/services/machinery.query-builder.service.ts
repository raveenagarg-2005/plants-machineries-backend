import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";
import { MACHINERY_MODEL_ENUMS } from "../models/machinery/machinery.model.enum";
import { MachineryCategoryModel } from "../models/machinery-category/machinery.category.model";
import { MachinerySubCategoryModel } from "../models/machinery-subcategory/machinery.subcategory.model";
import { BrandModel } from "@/features/brand/models/brand.model";



class MachineryQueryBuilderService {


    buildQuery = async (queryParams: any): Promise<any> => {
        const {
            // auctionStatus,
            queryType,
            category,
            subCategory,
            modelYear,
            brand,
            condition,
            search,
            country,
            minPrice,
            maxPrice,
            // _listings,
            seller,
            status,
            // sortKey = "updatedAt",
            // sortOrder = "desc",
            visibility = "all",
        } = queryParams;
        const query: any = {};
        // query.listings = { $ne: "auction" };


        if (queryType === "auction") {
            query.auctionApprovalStatus = AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN.APPROVED
            query.auctionRunningStatus = { $ne: MACHINERY_MODEL_ENUMS.AUCTION_RUNNING_STATUS.CLOSED };
        }

        if (queryType === "pending_auction") {
            // delete query.listings;
            query.auction = {
                $exists: true,
                $ne: null,
            };
            query.isAuctionAllow = false
            query.allowForListingStatus = "approved"

        }

        delete query.isPremium;
        delete query.isMakeOfferable;

        switch (queryType) {
            case "classified":
                query.listings = { $in: ["buy_now", "premium"] };
                break;

            case "buy_now":
                query.listings = "buy_now";
                query.isMakeOfferable = true;
                query.isAuctionAllow = false
                // query.auction = null
                break;

            case "premium":
                query.listings = "premium";
                query.isPremium = true;
                break;

            default:
                break;
        }

        if (
            status &&
            [
                "pending",
                "approved",
                "rejected",
                "draft",
                "inactive",
                "expired",
                "sold",
                "archived",
            ].includes(status)
        ) {
            query.status = MACHINERY_MODEL_ENUMS.STATUS.ACTIVE;
            // query.visibility = MACHINERY_VISIBILITY.PUBLISHED;
            query.allowForListingStatus = "approved";
        }
        if (
            visibility &&
            visibility != "all" &&
            Object.values(MACHINERY_MODEL_ENUMS.VISIBILITY).includes(visibility)
        ) {
            query.visibility = visibility;
        }
        if (seller) query.seller = seller;

        if (category) {
            const categoryRegex = new RegExp(category, "i");
            const selectedCategory = await MachineryCategoryModel.findOne({ name: categoryRegex });
            query.category = selectedCategory?._id;
        }

        if (subCategory) {
            const subCategoryRegex = new RegExp(subCategory, "i");
            const selectedSubCategory = await MachinerySubCategoryModel.findOne({
                name: subCategoryRegex,
            });
            query.subCategory = selectedSubCategory?._id;
        }

        if (modelYear) query.modelYear = modelYear;
        if (brand) {
            const brandRegex = new RegExp(brand, "i");
            const selectedBrand = await BrandModel.findOne({ name: brandRegex });
            query.brand = selectedBrand?._id;
        }
        if (condition) query.condition = condition;
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } },
            ];
        }
        if (country) query.location = { $regex: country, $options: "i" };

        const min = parseFloat(minPrice) || 0;
        const max = parseFloat(maxPrice) || Number.MAX_SAFE_INTEGER;
        query.price = { $gte: min, $lte: max };
        return query;
    };

    buildSortOptions = (sort: string | undefined) => {
        const sortOptions: Record<string, 1 | -1> = {};

        switch (sort) {
            case "priceAsc":
                sortOptions.price = 1;
                break;
            case "priceDesc":
                sortOptions.price = -1;
                break;
            case "yearAsc":
                sortOptions.modelYear = 1;
                break;
            case "yearDesc":
                sortOptions.modelYear = -1;
                break;
            case "hoursAsc":
                sortOptions.hours = 1;
                break;
            case "hoursDesc":
                sortOptions.hours = -1;
                break;
            case "latest":

                // sortOptions.createdAt = -1;
                break;
            case "popular":
                sortOptions.viewCount = -1;

                break;

            // 🆕 Added sorting for category and brand name (nested fields)
            case "categoryAsc":
                sortOptions["category.name"] = 1;
                break;
            case "categoryDesc":
                sortOptions["category.name"] = -1;
                break;
            case "brandAsc":
                sortOptions["brand.name"] = 1;
                break;
            case "brandDesc":
                sortOptions["brand.name"] = -1;
                break;
        }

        return sortOptions;
    };

}

export const machineryQueryBuilderService = new MachineryQueryBuilderService()