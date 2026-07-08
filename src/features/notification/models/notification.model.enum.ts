import { ValueOf } from "../../../sockets/types/common.types";

export const NOTIFICATION_MODEL_ENUMS = {
    MODULE_TYPE: {
        AUCTION_DETAILS: "AuctionDetails",
        BID: "Bid",
        CONTACT_US: "ContactUs",
        IDENTITY_VERIFICATION: "IdentityVerification",
        INQUIRY: "Inquiry",
        SELL_BY_INQUIRY_REQUEST: "SellByInquiryRequest",
        MAKE_OFFER_AND_AVAILABILITY: "MakeOfferAndAvailability",
        MACHINERY: "Machinery",
        BLOG: "Blog",
        NEWS: "News",
        USER: "User",
        SUBSCRIBE: "Subscribe",
        INVOICE: "Invoice",
        SELLER_VERIFICATION: "SellerVerification",
        MACHINERY_UPDATE: "MachineryUpdate",
    },

    NOTIFICATION_TYPE: {
        AUCTION_DETAILS: "AuctionDetails",
        BID: "Bid",
        CONTACT_US: "ContactUs",
        IDENTITY_VERIFICATION: "IdentityVerification",
        INQUIRY: "Inquiry",
        SELL_BY_INQUIRY_REQUEST: "SellByInquiryRequest",
        MAKE_OFFER_AND_AVAILABILITY: "MakeOfferAndAvailability",
        MACHINERY: "Machinery",
        BLOG: "Blog",
        NEWS: "News",
        USER: "User",
        SUBSCRIBE: "Subscribe",
        INVOICE: "Invoice",
        SELLER_VERIFICATION: "SellerVerification",
        MACHINERY_UPDATE: "MachineryUpdate",
    },


} as const;

export type NotificationModuleType = ValueOf<typeof NOTIFICATION_MODEL_ENUMS.MODULE_TYPE>;
