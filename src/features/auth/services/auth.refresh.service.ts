import { generateTokens, verifyToken } from "../helpers/auth.token.helper";
import { UnauthorizedError } from "../../../helper/error-handler/ApiError";
import { SessionModel } from "../models/session.model";
import { User } from "../../user/models/user/user.model";



interface IAuthRefreshToken {
    sessionName: string,
    path: string,
    refreshTokenFromCookies: string,


}
class AuthRefreshTokenService {

    // async refreshToken(options: IAuthRefreshToken) {
    //     const { refreshTokenFromCookies } = options
    //     // const refreshToken = req.cookies[sessionName];

    //     if (!refreshTokenFromCookies) {
    //         throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     const decodedRefresh = verifyToken(refreshTokenFromCookies, "refresh");
    //     if (!decodedRefresh.valid && decodedRefresh.reason !== "EXPIRED") {
    //         throw new UnauthorizedError("Your session is invalid. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     const userId = decodedRefresh.payload?.id;
    //     if (!userId) {
    //         throw new UnauthorizedError("Invalid session data. Please log in again.", { actionKey: "LOGOUT" });
    //     }
    //     const user = await User.findById(userId).select("_id firstName lastName email role");
    //     if (!user) {
    //         throw new UnauthorizedError("User not found. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     const newUserPayload = {
    //         id: userId,
    //         firstName: user?.firstName,
    //         lastName: user?.lastName,
    //         email: user.email,
    //         role: user.role
    //     }
    //     let accessToken: string | null = null;
    //     let newRefreshToken: string | null = null;

    //     await withMongoTransaction(async (mongoSession) => {

    //         // Lookup session
    //         const session = await SessionModel
    //             .findOne({
    //                 userId: userId,
    //                 $or: [
    //                     { refreshToken: refreshTokenFromCookies },
    //                     { oldRefreshToken: refreshTokenFromCookies }
    //                 ],
    //             })
    //             .session(mongoSession)

    //         // No session or expired
    //         if (!session || session.expiresAt?.getTime() < Date.now()) {
    //             throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
    //         }

    //         const now = Date.now();
    //         const GRACE_PERIOD_MS = 1 * 60 * 60 * 1000; // 1 hour

    //         // --- CASE 1: Refresh token matches current ---
    //         if (session.refreshToken === refreshTokenFromCookies) {
    //             // Current token matches: rotate

    //             const tokens = generateTokens(newUserPayload);
    //             console.debug("Refresh token rotated");

    //             // Rotate refresh token
    //             session.oldRefreshToken = session.refreshToken;
    //             session.refreshToken = tokens.refreshToken;
    //             session.rotatedAt = new Date();
    //             session.expiresAt = new Date(now + JWT_CONFIG.COOKIE_OPTIONS!.maxAge);

    //             await session.save({ session: mongoSession });

    //             accessToken = tokens.accessToken;
    //             newRefreshToken = tokens.refreshToken;
    //         }
    //         // --- CASE 2: Refresh token matches old token within grace period ---
    //         else if (
    //             session.oldRefreshToken === refreshTokenFromCookies &&
    //             session.rotatedAt &&
    //             now - session.rotatedAt.getTime() <= GRACE_PERIOD_MS
    //         ) {
    //             // Generate new access token, but **do not rotate old refresh token**
    //             accessToken = generateTokens(newUserPayload).accessToken;
    //             newRefreshToken = session.refreshToken; // keep same token
    //             console.debug("Refresh token reuse within grace period", {
    //                 reason: "grace_period",
    //                 action: "skip_rotation",
    //             });
    //         }
    //         // --- CASE 3: Token invalid / outside grace period ---
    //         else {
    //             throw new UnauthorizedError("Your session is no longer valid. Please log in again.", { actionKey: "LOGOUT" });
    //         }

    //         // cookieHelper.setCookie(res, {
    //         //     exp: "7d",
    //         //     key: sessionName,
    //         //     path,
    //         //     value: newRefreshToken!,
    //         // });
    //     });

    //     return {
    //         accessToken,
    //         newRefreshToken
    //     }

    // }

    // async refreshToken(options: IAuthRefreshToken) {
    //     const { refreshTokenFromCookies } = options

    //     if (!refreshTokenFromCookies) {
    //         throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     const decodedRefresh = verifyToken(refreshTokenFromCookies, "refresh");

    //     if (!decodedRefresh.valid && decodedRefresh.reason !== "EXPIRED") {
    //         throw new UnauthorizedError("Your session is invalid. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     const decodedPayload = decodedRefresh.payload;
    //     const userId = decodedPayload.sub;

    //     if (!userId) {
    //         throw new UnauthorizedError("Invalid session data. Please log in again.", { actionKey: "LOGOUT" });
    //     }
    //     const user = await User.findById(userId).select("_id firstName lastName email role");

    //     if (!user) {
    //         throw new UnauthorizedError("User not found. Please log in again.", { actionKey: "LOGOUT" });
    //     }


    //     const session = await SessionModel.findOneAndUpdate({
    //         _id: decodedPayload.jti,
    //         userId: userId,
    //     },
    //         {
    //             $set: { rotatedAt: new Date() }
    //         },
    //         { new: true }
    //     )

    //     if (!session || session.expiresAt?.getTime() < Date.now()) {
    //         throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
    //     }

    //     return generateTokens({
    //         id: userId,
    //         firstName: user?.firstName,
    //         lastName: user?.lastName,
    //         email: user.email,
    //         role: user.role,
    //         storeId: session._id
    //     })

    // }


    async refreshToken(options: IAuthRefreshToken) {
        const { refreshTokenFromCookies } = options;

        if (!refreshTokenFromCookies) {
            throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
        }

        const decodedRefresh = verifyToken(refreshTokenFromCookies, "refresh");

        if (!decodedRefresh.valid && decodedRefresh.reason !== "EXPIRED") {
            throw new UnauthorizedError("Your session is invalid. Please log in again.", { actionKey: "LOGOUT" });
        }

        const decodedPayload = decodedRefresh.payload;
        const userId = decodedPayload.sub;
        const sessionId = decodedPayload.sid;
        const presentedJti = decodedPayload.jti;

        if (!userId || !sessionId || !presentedJti) {
            throw new UnauthorizedError("Invalid session data. Please log in again.", { actionKey: "LOGOUT" });
        }

        const user = await User.findById(userId).select("_id firstName lastName email role");
        if (!user) {
            throw new UnauthorizedError("User not found. Please log in again.", { actionKey: "LOGOUT" });
        }

        const session = await SessionModel.findOne({ _id: sessionId, userId });

        if (!session || session.expiresAt?.getTime() < Date.now()) {
            throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
        }

        if (session.currentJti !== presentedJti) {
            await SessionModel.deleteOne({ _id: session._id });
            throw new UnauthorizedError("Session expired. Please log in again.", { actionKey: "LOGOUT" });
        }

        const { accessToken, refreshToken, refreshPayload } = generateTokens({
            id: userId,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            storeId: String(session._id)
        });
        const newJti = refreshPayload.jti;

        session.currentJti = newJti;
        session.rotatedAt = new Date();
        await session.save();

        return { accessToken, refreshToken }
    }
}


export const authRefreshTokenService = new AuthRefreshTokenService();