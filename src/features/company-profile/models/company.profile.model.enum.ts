import { ValueOf } from "@/sockets/types/common.types"

export const COMPANY_PROFILE_MODEL_ENUMS = {
    STATUS: {
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected"
    },
    DEALS_IN: {
        USED: "used",
        REFURBISHED: "refurbished",
        NEW: "new"
    }

} as const


export type CompanyStatus = ValueOf<typeof COMPANY_PROFILE_MODEL_ENUMS.STATUS>
export type CompanyDealsIn = ValueOf<typeof COMPANY_PROFILE_MODEL_ENUMS.DEALS_IN>

