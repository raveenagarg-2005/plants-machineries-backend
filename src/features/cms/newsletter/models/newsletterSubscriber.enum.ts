import { ValueOf } from "@/sockets/types/common.types";


export const NEWSLETTER_SUBSCRIBER_MODEL_ENUMS = {

    SOURCE: {
        PUBLIC: "public",
        ADMIN: "admin"
    }
} as const


export type NewsLetterSource = ValueOf<typeof NEWSLETTER_SUBSCRIBER_MODEL_ENUMS.SOURCE>;
