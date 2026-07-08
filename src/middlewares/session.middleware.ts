import {
  Application,
  NextFunction,
  Request,
  Response,
} from "express-serve-static-core";
import { cookieHelper } from "../helper/cookie/cookie.helper";
import { verifyToken } from "../features/auth/helpers/auth.token.helper";
import { validateObjectId } from "../utils/mongo.helper";
import { ApiError } from "../helper/error-handler/ApiError";
import { asyncRequestStorageContext } from "../config/asyncStorage";


export function setupPlaceSessionConfig(app: Application) {

  function attachPreSessionOptions() {
    app.use((req, _res, next) => {
      console.log(req.headers)
      const clientType = (
        (req.headers["client-type"] || "") as string
      )?.toLowerCase() as "mobile" | "web" | "unknown";
      const clientPlatform = (
        (req.headers["client-platform"] || "") as string
      )?.toLowerCase() as "android" | "ios" | null;
      const payload = {
        ...req.sessionOptions,
        ...cookieHelper.buildSessionOptions(req.originalUrl),
        deviceType: clientType,
        devicePlatform: clientPlatform,
        hasSession: false,
        // hasSession: null,
      };
      req.sessionOptions = payload;
      return next();
    });
  }

  function initializeSessionOptions() {
    app.use((req, _res, next) => {
      const { sessionName } = req.sessionOptions || {};
      const refreshToken = sessionName ? req.cookies[sessionName] : undefined;
      const accessToken = req.header("Authorization")?.replace("Bearer ", "");
      if (!accessToken || !refreshToken) {
        req.user = undefined as any;
        return next();
      }

      const decodedAccess = verifyToken(accessToken, "access");


      // if access token is invalid and the reason is not expired, then clear the user session
      // for example, if the access token is invalid due to invalid signature or malformed, then clear the user session
      // but for expired access token, we can still use the refresh token to get a new access token,
      // so we don't clear the user session

      if (!decodedAccess.valid && decodedAccess.reason !== "EXPIRED") {
        console.log(`[DESERIALIZE] ${req.method} ${req.originalUrl} → Invalid access token: ${decodedAccess.reason} clearing user session`);
        req.user = undefined as any;
        return next();
      }

      const decodedRefresh = verifyToken(refreshToken, "refresh");

      if (!decodedRefresh.valid) {
        console.log(`[DESERIALIZE] ${req.method} ${req.originalUrl} → Invalid refresh token: ${decodedRefresh.reason} → Clearing user session`);
        req.user = undefined as any;
        return next();
      }
      const { sub: id, email, role } = decodedRefresh.payload;
      req.user = {
        _id: validateObjectId(id, false),
        id,
        email,
        role,
      };

      req.sessionOptions = { ...req.sessionOptions, hasSession: true };
      console.log(`[DESERIALIZE] ${req.method} ${req.originalUrl} → User id: ${id}`);

      next();
    });

    app.use((req, _res, next) => {
      const userId = req.user?.id;
      asyncRequestStorageContext.run(
        {
          userId,
          requestId: req.headers["x-request-id"] as string,
        },
        () => next(),
      );
    });
  }

  function initializeAutoCleanupSession() {
    app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
      const options = req?.sessionOptions;

      if (
        err instanceof ApiError &&
        err.statusCode === 401 &&
        options &&
        err.actionKey === "LOGOUT"
      ) {
        const { path, sessionName } = options;
        cookieHelper.clearCookie(res, { key: sessionName, path });
      }

      next(err);
    });
  }

  return {
    attachPreSessionOptions,
    initializeSessionOptions,
    initializeAutoCleanupSession,
  };
}

export type SetupPlaceSessionConfig = ReturnType<
  typeof setupPlaceSessionConfig
>;
