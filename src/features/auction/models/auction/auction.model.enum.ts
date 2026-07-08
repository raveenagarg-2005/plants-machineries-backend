import { ValueOf } from "../../../../sockets/types/common.types";
export const AUCTION_MODEL_ENUMS = {
    AUCTION_TYPE: {
        STANDARD: "standard",
        INSPECTED: "inspected",
        NO_RESERVE: "no-reserve",
    },

    STATUS: {
        UPCOMING: "upcoming",
        ACTIVE: "active",
        CLOSED: "closed"
    },

    APPROVED_BY_ADMIN: {
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected",
    },
} as const;

export type AuctionType = ValueOf<typeof AUCTION_MODEL_ENUMS.AUCTION_TYPE>;

export type AuctionStatus = ValueOf<typeof AUCTION_MODEL_ENUMS.STATUS>;

export type AuctionAppovedByAdminStatus =
    ValueOf<typeof AUCTION_MODEL_ENUMS.APPROVED_BY_ADMIN>;