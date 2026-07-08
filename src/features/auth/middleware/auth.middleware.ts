import { Request, Response, NextFunction } from "express-serve-static-core";
import { UnauthorizedError } from "../../../helper/error-handler/ApiError";
import { verifyToken } from "../helpers/auth.token.helper";
import { validateObjectId } from "../../../utils/mongo.helper";
import { SessionModel } from "../models/session.model";
import { User } from "../../user/models/user/user.model";

class AuthMiddlewareClass {
  verifyAccessToken = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ) => {

    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
      throw new UnauthorizedError("Please log in to continue.")
    }
    const decodedAccess = verifyToken(token, "access");

    const isTokenValid = decodedAccess.valid;
    if (!isTokenValid) {
      throw new UnauthorizedError("Your session is invalid. Please log in again.")
    }

    const accessPayload = decodedAccess.payload ?? {};


    if (!accessPayload.sub) {
      throw new UnauthorizedError("Session verification failed. Please log in again.")
    }

    req.user = {
      _id: validateObjectId(accessPayload.sub),
      role: accessPayload.role,
      id: accessPayload.sub,
    };
    return next();
  };

  verifyRefreshTokenSession = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ) => {
    const methodToCheck = ["POST", "PATCH", "PUT", "DELETE"];
    const { sessionName } = req.sessionOptions || {};
    const refreshTokenFromCookies = req.cookies[sessionName];

    const decodeRefresh = verifyToken(refreshTokenFromCookies, "refresh");

    if (!decodeRefresh.valid) {
      throw new UnauthorizedError("Session expired. Please log in again.")
    }
    if (methodToCheck.includes(req.method)) {

      const refreshPayload = decodeRefresh.payload
      const session = await SessionModel.findOne({
        _id: refreshPayload.sid,
        userId: String(req.user?._id),
      });
      if (!session || session.expiresAt?.getTime() < Date.now()) {
        throw new UnauthorizedError("Your session has expired. Please log in again.", {
          actionKey: "LOGOUT"
        })
      }
    }
    return next();
  };

  verifySessionIntegrity = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ) => {
    const { sessionName } = req.sessionOptions || {};

    const refreshToken = req.cookies[sessionName];
    const accessToken = req.header("Authorization")?.replace("Bearer ", "");

    if (!refreshToken || !accessToken) {
      throw new UnauthorizedError("Missing tokens", {
        actionKey: "LOGOUT"
      })
    }

    const refresh = verifyToken(refreshToken, "refresh");
    const access = verifyToken(accessToken, "access");

    if (!refresh.valid || !access.valid) {
      throw new UnauthorizedError("Your session has expired. Please log in again.")
    }

    if (refresh.payload.bid !== access.payload.bid) {
      throw new UnauthorizedError("Unauthorized: invalid session.")
    }

    return next();
  };


  attachUserToRequest = async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user?._id
    const user = await User.findOne({ _id: userId, status: "active" });
    if (!user) {
      throw new UnauthorizedError("User account not found. Please log in again.", {
        actionKey: "LOGOUT"
      })
    }

    const payload = {
      _id: validateObjectId(user._id),
      id: String(user?._id),
      role: user?.role,
      firstName: user?.firstName as string,
      lastName: user?.lastName as string,
      email: user?.email as string,
      company_detail: user?.company_detail,
    };

    req.user = payload;
    return next();
  };

  secure() {

    return [
      this.verifyAccessToken,
      this.verifyRefreshTokenSession,
      this.verifySessionIntegrity,
      this.attachUserToRequest
    ];
  }
}

export const authMiddlewareService = new AuthMiddlewareClass();
