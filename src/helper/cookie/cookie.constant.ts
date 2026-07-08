import { ENV } from "../../config/env.config";
export type ExpirationProps = `${number}${'s' | 'm' | 'h' | 'd'}`;


const envPrefixMap: Record<string, string> = {
    development: "dev_",
    staging: "stage_",
    production: "",
};
const PREFIX = envPrefixMap[ENV.NODE_ENV] ?? "dev_";

export const COOKIE_KEYS = {
    // main session
    ACCESS_TOKEN: `${PREFIX}access_token`,
    USER_SESSION: `${PREFIX}user_session`,
    ADMIN_SESSION: `${PREFIX}admin_session`,
} as const;

console.log(COOKIE_KEYS)
export type CookieKey = keyof typeof COOKIE_KEYS;
