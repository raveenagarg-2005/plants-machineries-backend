import { CookieOptions, Response } from "express";
import { productionEnvironments } from "../../config/env.config";
import { ENV } from "../../config/env.config";
import { ExpirationProps } from "./cookie.constant";
import { generateExpTime } from "../../utils/dates";
import { COOKIE_KEYS } from "./cookie.constant";

interface IBaseCookieOptions {
    path: string;
    httpOnly?: boolean;
}

interface ISetCookieOptions extends IBaseCookieOptions {
    exp: ExpirationProps;
}

interface IClearCookieOptions extends IBaseCookieOptions { }

interface ISetCookiePayload extends ISetCookieOptions {
    key: string;
    value: string | unknown;
}

interface IClearCookiePayload extends IClearCookieOptions {
    key: string;
}


export function createCookieHelper() {
    function getDomainByEnvironment() {
        const isUsingNgrok = ENV.IS_USING_NGROK;

        if (isUsingNgrok) return undefined;
        if (ENV.NODE_ENV === "staging") return ".stage.steelplantandmachinery.mexxiss.com";
        if (ENV.NODE_ENV === "production") return ".steelplantandmachinery.mexxiss.com";
        return "localhost";
    }

    function buildSessionOptions(baseUrl: string) {
        const sessionOptions = {
            "/api/v1/user": {
                sessionName: COOKIE_KEYS.USER_SESSION,
                accessTokenName: COOKIE_KEYS.ACCESS_TOKEN,
                role: "user",
            },
            "/api/v1/admin": {
                sessionName: COOKIE_KEYS.ADMIN_SESSION,
                accessTokenName: COOKIE_KEYS.ACCESS_TOKEN,
                role: "admin",
            },
        } as const;

        const path = Object.keys(sessionOptions).find((key) =>
            baseUrl?.startsWith(key)
        ) as string;
        const options = sessionOptions[path as keyof typeof sessionOptions];
        const sessionConfig =
            path && options
                ? options
                : { accessTokenName: "default_access_token", sessionName: "defaultSession", role: "unknown" as const };
        const { sessionName, role, accessTokenName } = sessionConfig;
        return { path, sessionName, role, requestOrigin: role, accessTokenName };
    }

    function buildDefaultCookieOptions(
        options: IBaseCookieOptions
    ): CookieOptions {
        const { httpOnly = true, path } = options;
        const ngrokUsed = ENV.IS_USING_NGROK;
        let domain = getDomainByEnvironment();
        let sameSite: CookieOptions["sameSite"] = "lax";
        let secure = ENV.NODE_ENV !== "development" &&
            productionEnvironments.includes(ENV.NODE_ENV);

        if (ngrokUsed || ENV.NODE_ENV === "staging") {
            sameSite = "none";
            secure = true;
            domain = undefined;
        }

        return {
            httpOnly,
            secure,
            sameSite,
            path,
            domain,
        };
    }

    function buildCookieOptions(payload: ISetCookieOptions) {
        const { path, httpOnly, exp } = payload;

        const expiration = generateExpTime(exp);
        return {
            ...buildDefaultCookieOptions({ path, httpOnly }),
            expires: expiration,
        };
    }

    function buildClearCookieOptions(payload: IClearCookieOptions) {
        const { path, httpOnly } = payload;
        const options = buildDefaultCookieOptions({ path, httpOnly });
        return options;
    }


    function setCookie(res: Response, payload: ISetCookiePayload) {
        const { key, value, path, httpOnly = true, exp } = payload;
        const options = buildCookieOptions({ exp, path, httpOnly });
        res.cookie(key, value, options);
    }

    function clearCookie(res: Response, payload: IClearCookiePayload) {
        const { key, path, httpOnly } = payload;
        const options = buildClearCookieOptions({ path, httpOnly });
        res.clearCookie(key, options);
    }

    return {
        buildSessionOptions,
        buildDefaultCookieOptions,
        setCookie,
        clearCookie,
    };
}

const cookieHelper = createCookieHelper();

export { cookieHelper };
