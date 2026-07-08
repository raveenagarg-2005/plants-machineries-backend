import { AUCTION_MODEL_ENUMS } from "@/features/auction/models/auction/auction.model.enum";
import { ValueOf } from "../../../../sockets/types/common.types";


export const MACHINERY_MODEL_ENUMS = {

    VISIBILITY: {
        DRAFT: "draft",
        PUBLISHED: "published",
    },
    STATUS: {
        ACTIVE: "active",
        SUSPENDED: "suspended",
        DELETED: "deleted",
    },
    AVAILABILITY: {
        AVAILABLE: "available",
        SOLD: "sold",
    },
    CONDITION: {
        USED: "used",
        REFURBISHED: "refurbished",
        NEW: "new"
    },
    RUNNING_TYPE: {
        HOURS: "hours",
        KM: "km",
    },

    LISTINGS: {
        PREMIUM: "premium",
        BUY_NOW: "buy_now",
        AUCTION: "auction"
    },
    ALLOW_FOR_LISTING_STATUS: {
        // UNVERIFIED: "unverified",
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected",
        // INACTIVE: "inactive"
    },
    AUCTION_RUNNING_STATUS: AUCTION_MODEL_ENUMS.STATUS
} as const;

export type MachineryVisibility = ValueOf<typeof MACHINERY_MODEL_ENUMS.VISIBILITY>;
export type MachineryStatus = ValueOf<typeof MACHINERY_MODEL_ENUMS.STATUS>;
export type MachineryAvailability = ValueOf<typeof MACHINERY_MODEL_ENUMS.AVAILABILITY>;
export type MachineryCondition = ValueOf<typeof MACHINERY_MODEL_ENUMS.CONDITION>;
export type MachineryRuningType = ValueOf<typeof MACHINERY_MODEL_ENUMS.RUNNING_TYPE>;
export type MachineryListingType = ValueOf<typeof MACHINERY_MODEL_ENUMS.LISTINGS>;
export type MachineryAllowForlistingStatus = ValueOf<typeof MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS>;






