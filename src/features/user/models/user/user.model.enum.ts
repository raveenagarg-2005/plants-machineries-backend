import { ValueOf } from "../../../../sockets/types/common.types";

export const USER_MODEL_ENUMS = {
    ROLE: {
        SELLER: "seller",
        BUYER: "buyer",
        ADMIN: "admin",
    },

    STATUS: {
        ACTIVE: "active",
        IN_ACTIVE: "inactive",
    },

    SELLER_VERIFICATION_STATUS: {
        UNVERIFIED: "unverified",
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected",
    },
} as const;

export type UserRole = ValueOf<typeof USER_MODEL_ENUMS.ROLE>;

export type UserStatus = ValueOf<typeof USER_MODEL_ENUMS.STATUS>;

export type SellerVerificationStatus =
    ValueOf<typeof USER_MODEL_ENUMS.SELLER_VERIFICATION_STATUS>;