import { ValueOf } from "../../../sockets/types/common.types";

export const PAYMENT_MODEL_ENUMS = {
    PAYMENT_PURPOSE: {
        SUBSSCRIPTION: "subscription",
        AUCTION_SECURITY_DEPOSIT: "auction_security_deposit",
        MACHINERY_SALE: "machinery_sale",
        INVOICE: "invoice"
    },
    STATUS: {
        SUCCEEDED: "succeeded",
        PENDING: "pending",
        FAILED: "failed",
        REFUNDED: "refunded"
    }



} as const;

export type PaymentPurposeType = ValueOf<typeof PAYMENT_MODEL_ENUMS.PAYMENT_PURPOSE>;
export type PaymentStatusType = ValueOf<typeof PAYMENT_MODEL_ENUMS.STATUS>;

