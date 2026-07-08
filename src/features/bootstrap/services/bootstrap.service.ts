import { BrandModel } from "@/features/brand/models/brand.model";
import { MachineryCategoryModel } from "@/features/machinery/models/machinery-category/machinery.category.model";
import { CompanyProfileModel } from "@/features/company-profile/models/company.profile.model";
import { COMPANY_PROFILE_MODEL_ENUMS } from "@/features/company-profile/models/company.profile.model.enum";
import { MACHINERY_MODEL_ENUMS } from "@/features/machinery/models/machinery/machinery.model.enum";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";
import { omit } from "lodash";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";



class BootstrapService {

    private prepareOptions = <T extends string | number>(params: {
        data?: T[];
        labelOverrides?: Partial<Record<T, string>>;
        order?: T[];
    }) => {
        const { data, labelOverrides, order } = params;

        if (!data?.length) return [];

        const mapped = data.map((d) => {
            const key = String(d);

            const label =
                (labelOverrides && labelOverrides[d]) ??
                key
                    .replace(/[_-]/g, " ")
                    .toLowerCase()
                    .replace(/\b\w/g, (c) => c.toUpperCase());

            return {
                _id: key,
                value: d,
                label,
            };
        });

        if (order?.length) {
            const orderMap = new Map(order.map((v, i) => [String(v), i]));

            return mapped.sort((a, b) => {
                const aIndex = orderMap.get(a.value as any) ?? 9999;
                const bIndex = orderMap.get(b.value as any) ?? 9999;
                return aIndex - bIndex;
            });
        }

        return mapped;
    };

    private getBrands = async () => {
        return await BrandModel.find()
            .select("name image details")
            .populate("image")
            .lean();
    };

    private getCategories = async () => {
        return await MachineryCategoryModel.find({
            isEnable: true,
            subCategoryId: {
                $not: { $size: 0 },
            },
        })
            .select("name image subCategoryId")
            .populate("image subCategoryId")
            .lean();
    };

    private getMachineryFormOptions = async (userId?: MongoObjectId) => {
        const [brands, categories, company] = await Promise.all([
            this.getBrands(),
            this.getCategories(),

            CompanyProfileModel.findOne(
                { seller_id: userId },
                { deals_in: 1 }
            ).lean(),
        ]);

        const dealsIn = this.prepareOptions({ data: company?.deals_in });

        const listingType = this.prepareOptions(
            {
                data: Object.values(omit(MACHINERY_MODEL_ENUMS.LISTINGS, "AUCTION")),
                labelOverrides: {
                    buy_now: "Make Offer"
                }
            }

        );


        const runningType = this.prepareOptions(
            { data: Object.values(MACHINERY_MODEL_ENUMS.RUNNING_TYPE) }
        );

        const condition = this.prepareOptions(
            { data: Object.values(MACHINERY_MODEL_ENUMS.CONDITION) }
        );

        return {
            categories,
            brands,
            dealsIn,
            listingType,
            runningType,
            condition,

        };
    };

    private getMachineryListingSearchOptions = async (userId?: MongoObjectId) => {
        const [brands, categories, company] = await Promise.all([
            this.getBrands(),
            this.getCategories(),

            CompanyProfileModel.findOne(
                { seller_id: userId },
                { deals_in: 1 }
            ).lean(),
        ]);

        const dealsIn = this.prepareOptions({ data: company?.deals_in });

        const listingType = this.prepareOptions(
            {
                data: Object.values(MACHINERY_MODEL_ENUMS.LISTINGS),
                labelOverrides: {
                    buy_now: "Make Offer"
                },
                order: ["auction", "buy_now", "premium"]
            }

        );

        const runningType = this.prepareOptions(
            { data: Object.values(MACHINERY_MODEL_ENUMS.RUNNING_TYPE) }
        );

        const condition = this.prepareOptions(
            { data: Object.values(MACHINERY_MODEL_ENUMS.CONDITION), order: ["new", "refurbished", "used"] }
        );


        const baseFilter = {
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            allowForListingStatus:
                MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED
        };

        const [lowDoc, highDoc] = await Promise.all([
            Machinery.findOne(baseFilter)
                .sort({ price: 1 })
                .select("price"),
            Machinery.findOne(baseFilter)
                .sort({ price: -1 })
                .select("price")
        ]);

        const priceRange = {
            low: lowDoc?.price ?? 0,
            high: highDoc?.price ?? 0
        };

        return {
            categories,
            brands,
            dealsIn,
            listingType,
            runningType,
            condition,
            priceRange
        };
    };

    private getCompanyFormOptions = async () => {
        const [categories] = await Promise.all([
            this.getCategories(),
        ]);

        const dealsIn = this.prepareOptions(
            { data: Object.values(COMPANY_PROFILE_MODEL_ENUMS.DEALS_IN) }
        );

        return {
            categories,
            dealsIn,
        };
    };


    private machineryListingOptions = async (userId?: any) => {

        const listingStatusRawOptions = {
            SUSPENDED: "suspended",
            ...MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS

        } as const;
        const listingTypeRawOptions = {
            ALL: "all",
            ...omit(MACHINERY_MODEL_ENUMS.LISTINGS, ["AUCTION"]),
        } as const;

        const listingStatusOptions = this.prepareOptions(
            {
                data: Object.values(listingTypeRawOptions),
                labelOverrides: {
                    all: "All",
                    buy_now: "Make Offer",
                    premium: "Premium",
                },
                order: ["all", "buy_now", "premium"]
            });


        const listingStatusFilter = listingStatusOptions.map((l) => ({
            ...l,
            subFilters: this.prepareOptions(
                {
                    data: Object.values(listingStatusRawOptions),
                    labelOverrides: {
                        suspended: "Suspended",
                        approved: "Approved",
                        pending: "Pending Approval",
                        rejected: "Rejected",
                    },
                    order: ["all", "approved", "pending", "rejected", "suspended"]
                })
        }));

        const filter = {
            seller: userId,
            status: { $ne: MACHINERY_MODEL_ENUMS.STATUS.DELETED },
            auction: null,
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE
        }

        const machinery = userId ? await Machinery.findOne(filter, { _id: 1 }) : null
        return { listingStatusFilter, visible: Boolean(machinery) };
    };

    private auctionListingOptions = async (userId?: any) => {

        const auctionApporvedByAdminRaw = {
            ALL: "all",
            ...AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN
        } as const;
        const auctionStatusOptions = this.prepareOptions(
            {
                data: Object.values(auctionApporvedByAdminRaw),
                labelOverrides: {
                    all: "All",
                    approved: "Approved",
                    pending: "Pending Approval",
                    rejected: "Rejected"
                },
                order: ["all", "approved", "pending", "rejected"]
            });

        const auctionStatusFilter = auctionStatusOptions.map((s) => ({
            ...s,
            subFilters:
                s.value === "pending" || s.value === "rejected"
                    ? []
                    : this.prepareOptions({
                        data: Object.values(AUCTION_MODEL_ENUMS.STATUS),
                        labelOverrides: {
                            active: "Live",
                            closed: "Ended",
                            upcoming: "Upcoming",
                        },
                        order: ["active", "upcoming", "closed"],
                    }),
        }));

        const filter = {
            seller: userId,
            status: { $ne: MACHINERY_MODEL_ENUMS.STATUS.DELETED },
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            auction: { $ne: null },
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE
        }

        const machinery = userId ? await Machinery.findOne(filter, { _id: 1 }) : null
        return {
            auctionStatusFilter,
            visible: Boolean(machinery)
        };
    };

    private soldListingOptions = async (userId?: any) => {

        const auctionApporvedByAdminRaw = {
            ALL: "all",
            ...MACHINERY_MODEL_ENUMS.LISTINGS
        } as const;
        const soldListingTypeFilters = this.prepareOptions(
            {
                data: Object.values(auctionApporvedByAdminRaw),
                labelOverrides: {
                    all: "All",
                    auction: "Auctions",
                    premium: "Premium",
                    buy_now: "Make offer"
                },
                order: ["all", "buy_now", "premium", "auction"]
            });

        const filter = {
            seller: userId,
            status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,
            availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.SOLD
        }
        const machinery = userId ? await Machinery.findOne(filter, { _id: 1 }) : null


        return {
            soldListingTypeFilters,
            visible: Boolean(machinery)
        };
    };

    private getDealerListingOptions = async () => {
        const categories = (await this.getCategories()).map((d) => {
            return {
                _id: d?._id,
                value: d?.name,
                label: d?.name
            }
        });

        const dealsIn = this.prepareOptions({ data: Object.values(COMPANY_PROFILE_MODEL_ENUMS.DEALS_IN) });
        return {
            categories,
            dealsIn
        };
    };


    getBootstrapData = async (options: { userId: MongoObjectId, type: string }) => {
        const { type, userId } = options ?? {}
        const allowedTypes = [
            "brands",
            "categories",
            "machineryFormOptions",
            "companyFormOptions",
            "machineryListingOptions",
            "auctionListingOptions",
            "soldListingOptions",
            "getDealerListingOptions",
            "machineryListingSearchOptions"
        ] as const;

        type AllowedType = (typeof allowedTypes)[number];

        const requestedTypes = type?.split(",") || [];

        const validTypes: AllowedType[] = requestedTypes.filter(
            (t): t is AllowedType =>
                allowedTypes.includes(t as AllowedType)
        );

        const handlers: Record<AllowedType, () => Promise<any>> = {
            brands: () => this.getBrands(),
            categories: () => this.getCategories(),
            machineryFormOptions: () =>
                this.getMachineryFormOptions(userId),
            companyFormOptions: () =>
                this.getCompanyFormOptions(),
            machineryListingOptions: () => this.machineryListingOptions(userId),
            auctionListingOptions: () => this.auctionListingOptions(userId),
            soldListingOptions: () => this.soldListingOptions(userId),
            getDealerListingOptions: () => this.getDealerListingOptions(),
            machineryListingSearchOptions: () => this.getMachineryListingSearchOptions()

        };

        const result: Partial<Record<AllowedType, any>> = {};

        await Promise.all(
            validTypes.map(async (t) => {
                result[t] = await handlers[t]();
            })
        );

        return {
            serverTime: new Date().toISOString(),
            ...result,
        };
    };
}

export const bootstrapService = new BootstrapService();


