import { Request, Response } from "express";
import { authService } from "../services/auth.service";
import { cookieHelper } from "../../../helper/cookie/cookie.helper";
import { authRefreshTokenService } from "../services/auth.refresh.service";
import { ApiError, UnauthorizedError } from "../../../helper/error-handler/ApiError";
import { COOKIE_KEYS } from "../../../helper/cookie/cookie.constant";

class AuthController {

    async getMe(req: Request, res: Response) {
        const { requestOrigin } = req.sessionOptions;
        const userId = req.user?._id;

        if (requestOrigin === "admin") {
            const result = await authService.getMeAdmin({
                userId
            });

            return res.sendApiResponse({
                raw: true,
                data: result
            });
        }

        const result = await authService.getMeUser({
            userId
        });

        return res.sendApiResponse({
            raw: true,
            data: result
        });
    }
    async login(req: Request, res: Response) {
        const { email, password, fcmToken, deviceId, role: loginRole } = req.body;
        const { sessionName, path, requestOrigin } = req.sessionOptions ?? {};
        const deviceInfo = req.headers["user-agent"] || "unknown";

        const payload = await authService.login({
            deviceInfo,
            email,
            password,
            loginRole,
            requestOrigin,
            deviceId,
            fcmToken
        })

        cookieHelper.setCookie(res, {
            exp: "7d",
            key: sessionName,
            path,
            value: payload.refreshToken
        });

        return res.sendApiResponse({
            data: {
                user: payload
            },
            raw: true
        })
    }
    async logout(req: Request, res: Response) {

        const deviceId = req.params?.deviceId;
        const { sessionName, path } = req.sessionOptions || {}
        const refreshTokenFromCookies = req.cookies[sessionName];

        if (!refreshTokenFromCookies) {
            throw new UnauthorizedError("Refresh token not found in cookies.")
        }

        await authService.logout({ deviceId, refreshTokenFromCookies });

        cookieHelper.clearCookie(res, {
            key: COOKIE_KEYS.ACCESS_TOKEN,
            path,
        })

        cookieHelper.clearCookie(res, {
            key: sessionName,
            path,
        })
        return res.sendApiResponse({
            message: "Logged out successfully"
        })
    }
    async refreshToken(req: Request, res: Response) {
        const { sessionName, path, } = req.sessionOptions
        const refreshTokenFromCookies = req.cookies[sessionName];
        const payload = await authRefreshTokenService.refreshToken({
            path,
            refreshTokenFromCookies,
            sessionName
        })

        cookieHelper.setCookie(res, {
            exp: "7d",
            key: sessionName,
            path,
            value: payload.refreshToken,
        });
        return res.sendApiResponse({
            raw: true,
            data: payload
        })
    }

    async initiateSignupProcess(req: Request, res: Response) {
        const { email } = req.body;
        const payload = req.body;
        await authService.initiateSignupProcess({ email, payload });
        return res.sendApiResponse({
            message: "OTP sent successfully."
        })

    }

    async commitSigupProcess(req: Request, res: Response) {
        const { email, otp } = req.body;
        if (!email) {
            throw new ApiError(400, "Email is required");
        }

        if (!otp) {
            throw new ApiError(400, "OTP is required");
        }
        const user = await authService.commitSigupProcess({ email, otp })

        return res.sendApiResponse({
            data: {
                user
            },
            message: "Your account has been created and email verified successfully.",
            statusCode: 201,
        });


    }

    async initiateResetPassword(req: Request, res: Response) {
        const { email } = req.body;
        const { requestOrigin } = req.sessionOptions
        if (!email) {
            throw new ApiError(400, "Email is required.")
        }
        const { status } = await authService.initiateResetPassword({ email, requestOrigin });
        return res.sendApiResponse({
            message: "If this email is registered, you will receive password reset instructions.",
            data: { status }

        })

    }

    async commitResetPassword(req: Request, res: Response) {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            throw new ApiError(400, "please provide your reset password token along with the new password in order to continue.")
        }
        await authService.commitResetPassword({ newPassword, token });

        res.sendApiResponse({ message: "Password reset successful" });

    }

    async changePassword(req: Request, res: Response) {
        const userId = req.user._id
        const { oldPassword, newPassword } = req.body;
        await authService.changePassword({ newPassword, oldPassword, userId });

        res.sendApiResponse({ message: "Your password has been changed successfully." })


    }


}


const authController = new AuthController();

export { authController }