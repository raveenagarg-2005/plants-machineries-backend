import { ValueOf } from "../../../../sockets/types/common.types"


export const MACHINERY_UPDATE_FIELDS = {
    PRICE: "price",
    THUMBNAIL: "thumbnail",
    IMAGES: "images",
    VIDEOS: "videos"
} as const;

export const MACHINERY_UPDATE_MODEL_ENUMS = {
    VERIFICATION_STATUS: {
        PENDING: "pending",
        APPROVED: "approved",
        REJECTED: "rejected",
    },

    CHANGE_FIELDS: MACHINERY_UPDATE_FIELDS,
    REJECTED_FIELDS: MACHINERY_UPDATE_FIELDS
} as const

export type MachineryUpdateStatus = ValueOf<typeof MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS>
export type MachineryUpdateFields = ValueOf<typeof MACHINERY_UPDATE_FIELDS>
