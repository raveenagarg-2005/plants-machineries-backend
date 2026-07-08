import crypto from "crypto";
import { JWT_CONFIG } from "../../../config/auth";
import { ENV } from "../../../config/env.config";
import { generateTokens, verifyToken } from "../helpers/auth.token.helper";
import { ApiError, BadRequestError, UnauthorizedError } from "../../../helper/error-handler/ApiError";
import { OtpModel } from "../models/otp.model";
import { SessionModel } from "../models/session.model";
import { User } from "../../user/models/user/user.model";
import { generateOTP } from "../../../utils/generateOTP";
import { withMongoTransaction } from "../../../utils/mongo.helper";
import { notifyHubService } from "../../notification/services/notification.notify.service";
import { RequestOrigin } from "../types/auth.session.types";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { createFileLookupPipeline, createLookupPipeline } from "../../../helper/pipeline/pipeline.builder.helper";
import { NotificationModel } from "../../notification/models/notification.model";
import { RoomMemberModel } from "../../chat/models/roomMember.model";
import { UserRole } from "../../user/models/user/user.model.enum";

interface ILogin {
    email: string,
    password: string,
    loginRole: UserRole,
    requestOrigin: RequestOrigin,
    deviceInfo: string,
    fcmToken?: string,
    deviceId: string,
}

interface ISendSignupOtp {
    email: string,
    payload: any
}

class AuthService {

    async getMeAdmin(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}
        const user = await User
            .findById(userId)
            .populate("profile_img")
            .lean();

        if (!user) {
            throw new ApiError(404, "User not found")
        }
        return user;
    }

    async getMeUser(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}

        const userPromise = User.aggregate([
            { $match: { _id: userId } },

            ...(createLookupPipeline({
                from: "usersubscriptions",
                localField: "_id",
                foreignField: "userId",
                unwind: false,
                pipeline: [
                    ...(createLookupPipeline({
                        from: "plandetails",
                        localField: "planId",
                        as: "planDetails",
                        unwind: true,
                        preserveNull: false
                    }))
                ],
                as: "subscription"
            })),
            ...(createLookupPipeline({
                from: "identityverifications",
                localField: "_id",
                foreignField: "user",
                unwind: true,
                pipeline: [
                    {
                        $project: {
                            _id: 1,
                            country: 1,
                            unique_id_no: 1,
                            status: 1,
                            rejectReason: 1,
                            updatedAt: 1
                        }
                    }
                ],
                as: "identityVerification"
            })),

            ...(createFileLookupPipeline({
                localField: "profile_img",
                unwind: true
            })),

            ...(createLookupPipeline({
                from: "notifications",
                localField: "_id",
                foreignField: "recipient",
                unwind: false,
                pipeline: [
                    {
                        $match: {
                            isRead: false,
                        },
                    },
                    {
                        $sort: {
                            createdAt: -1,
                        },
                    },
                    {
                        $limit: 1,
                    },
                ],
                as: "notifications"
            })),

            {
                $addFields: {

                    hasUnreadNotifications: {
                        $gt: [{ $size: "$notifications" }, 0],
                    },
                },
            },
            {
                $project: {
                    notifications: 0,
                    devices: 0,
                }
            }
        ]);

        const notificationPromise = NotificationModel.countDocuments({
            isRead: false,
            recipient: userId,
        });

        const memberWithUnreadPromise = RoomMemberModel.findOne({
            userId: userId,
            $or: [
                { lastSeenAt: { $exists: false } },
                { $expr: { $lt: ["$lastSeenAt", "$roomLastActiveAt"] } },
            ],
        });


        const [[user], notification, memberWithUnread] =
            await Promise.all([
                userPromise,
                notificationPromise,
                memberWithUnreadPromise,
            ]);

        const payload = {
            ...user,
            hasUnreadNotifications: notification > 0,
            unreadNotificationCount: notification,
            hasUnreadChatMessages: Boolean(memberWithUnread),
        };
        return payload;

    }

    async login(options: ILogin) {
        const { email, password, fcmToken, deviceId, loginRole, requestOrigin, deviceInfo } = options

        const filter: Record<string, string> = {
            email,
            // status: "active",
            role: loginRole
        }

        if (requestOrigin == "admin") {
            filter.role = "admin"
        }
        const user = await User.findOne(filter).select("+password");


        if (!user) {
            throw new UnauthorizedError("Incorrect email or password")
        }

        const isPasswordCorrect = await user.comparePassword(password)

        if (!isPasswordCorrect) {
            throw new UnauthorizedError("Incorrect email or password")
        }


        if (user.status === "inactive") {
            throw new UnauthorizedError("Your account has been deactivated due to a violation of our Terms and Conditions. Please contact support for further assistance."
            );
        }
        if (fcmToken && deviceId) {
            await User.updateOne(
                { _id: user?._id, "devices.deviceId": { $ne: deviceId } },
                {
                    $addToSet: {
                        devices: {
                            deviceId,
                            fcmToken,
                        },
                    },
                }
            );
        }


        const sessionDoc = new SessionModel({
            userId: user._id,
            deviceInfo,
            expiresAt: new Date(Date.now() + JWT_CONFIG.COOKIE_OPTIONS!.maxAge),
        });

        const { accessToken, refreshToken, refreshPayload } = generateTokens({
            id: String(user._id),
            role: user?.role,
            email: user?.email,
            firstName: user?.firstName,
            lastName: user?.lastName,
            storeId: sessionDoc._id
        });

        sessionDoc.currentJti = refreshPayload.jti;

        await sessionDoc.save();

        return {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone,
            email: user.email,
            role: user?.role,
            isVerified: user.isVerified,
            accessToken,
            refreshToken,
        }
    }


    async logout(options: {
        deviceId: any,
        refreshTokenFromCookies: string
    }) {
        const { deviceId, refreshTokenFromCookies } = options ?? {}

        const decodedRefresh = verifyToken(refreshTokenFromCookies, "refresh")

        if (!decodedRefresh.valid) {
            throw new UnauthorizedError()
        }

        const { payload } = decodedRefresh ?? {}

        await withMongoTransaction(async (session) => {

            const sessionDoc = await SessionModel
                .findOneAndDelete({ _id: payload.sid })
                .session(session);

            if (!sessionDoc) {
                throw new UnauthorizedError("Session not found or already logged out.")
            }

            if (sessionDoc.userId) {
                await User.updateOne(
                    { _id: sessionDoc.userId },
                    {
                        $pull: {
                            devices: { deviceId },
                        },
                    },
                    {
                        session
                    }
                );
            }
        })

    }


    async initiateSignupProcess(options: ISendSignupOtp) {
        const { email, payload } = options

        if (!email) {
            throw new ApiError(400, "Email Is Required")
        }

        const isExists = await User.findOne({ email });
        if (isExists) {
            throw new ApiError(400, "This email is already registered. Try logging in or use a different email.");
        }

        const otp = generateOTP();
        const expireAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
        await OtpModel.findOneAndUpdate(
            { email },
            {
                $set: {
                    otp,
                    expireAt,
                    payload
                }
            },
            { upsert: true, new: true }
        );

        notifyHubService.notify(["email"], {
            email: {
                type: "OTP_TEMPLATE",
                destination: email,
                replacements: {
                    otp: otp,
                    time: "2"
                }
            }
        })


    }


    async commitSigupProcess(options: { email: string, otp: string }) {
        const { email, otp } = options;

        const newUser = await withMongoTransaction(async (session) => {

            const otpEntry = await OtpModel.findOne({ email }).session(session);

            if (!otpEntry) {
                throw new BadRequestError("Verification session expired. Please request a new OTP.")
            }
            if (otpEntry.expireAt < new Date()) {
                await OtpModel.deleteOne({ email }).session(session);
                throw new BadRequestError("Your OTP has expired. Please request a new verification code.");
            }

            if (otpEntry.otp !== otp) {
                throw new BadRequestError("Incorrect OTP. Please try again.");
            }

            if (!otpEntry.payload) {
                throw new BadRequestError("Verification session is invalid. Please restart the signup process.");
            }

            const existingUser = await User.findOne({ email });
            if (existingUser) {
                await OtpModel.deleteOne({ email }).session(session);
                throw new BadRequestError("An account with this email already exists. Please login instead.");
            }

            const [newUser] = await User.create([{
                ...otpEntry.payload,
                isEmailVerified: true,
            }], { session })

            await OtpModel.deleteOne({ email }).session(session);

            return newUser;
        })


        notifyHubService.notify(["email"], {
            email: {
                destination: email,
                type: "CONFIRMATION_EMAIL",
                replacements: {
                    user_name: `${newUser.firstName || ""} ${newUser.lastName || ""}`,
                    user_email: email,
                    login_link: `${ENV.CLIENT_URL}/login`,
                    support_link: `${ENV.CLIENT_URL}/contact-us`,
                },
            }
        })

        return {
            id: newUser._id,
            email: newUser.email,
            firstName: newUser.firstName,
            lastName: newUser.lastName,
        }
    }

    async initiateResetPassword(options: { email: string; requestOrigin: RequestOrigin }) {
        const { email, requestOrigin } = options;

        const filter = {
            email,
            ...(requestOrigin === "admin" && { role: "admin" }),
        };

        const user = await User.findOne(filter).select("+resetPasswordToken +resetPasswordExpire");

        if (!user) {
            return { status: "NOT_FOUND" };
        }

        if (user.status === "inactive") {
            return { status: "INACTIVE" };
        }

        const resetToken = crypto.randomBytes(20).toString("hex");

        const resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordToken = resetPasswordToken;
        user.resetPasswordExpire = new Date(Date.now() + 3600000);

        await user.save();

        const resetLink = `${ENV.CLIENT_URL}/reset-password?token=${resetToken}`;

        await notifyHubService.notify(["email"], {
            email: {
                destination: email,
                type: "RESET_PASSWORD",
                replacements: {
                    resetUrl: resetLink,
                },
            },
        });

        return { status: "SUCCESS" };
    }
    async commitResetPassword(options: { token: string, newPassword: string }) {
        const { token, newPassword } = options;

        // Hash the provided token for comparison
        const resetPasswordToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find the user with the matching token and valid expiration
        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() },
        });

        if (!user) {
            throw new ApiError(400, "Invalid or expired token")
        }

        user.password = newPassword;

        // Clear the reset token fields
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;

        // Save the user with the new password
        await user.save();


    }

    async changePassword(options: { userId: MongoObjectId, oldPassword: string, newPassword: string }) {
        const { userId, oldPassword, newPassword } = options;

        const user = await User.findById(userId).select("+password");
        if (!user) {
            throw new ApiError(404, "User not found")
        }

        const isMatch = await user.comparePassword(oldPassword);
        if (!isMatch) {
            throw new ApiError(404, "Current password is incorrect")
        }

        user.password = newPassword;
        await user.save();

    }
}


const authService = new AuthService();

export { authService }
