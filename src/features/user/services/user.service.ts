import { User, IPopulatedUser } from "../models/user/user.model";
import { PipelineStage } from "mongoose";
import { ApiError, NotFoundError } from "../../../helper/error-handler/ApiError";
import { withMongoTransaction, validateObjectId } from "../../../utils/mongo.helper";
import { IPopulatedIdentity } from "../models/identity/identity.model";
import { createFileLookupPipeline, createLookupPipeline } from "../../../helper/pipeline/pipeline.builder.helper";
import { notifyHubService } from "../../notification/services/notification.notify.service";
import { MongoObjectId } from "../../../types/mongo/mongo.type";

interface IGetUserById extends IPopulatedUser {
    identityVerification: IPopulatedIdentity
}
class UserService {
    async getUserById(options: { userId: MongoObjectId }) {
        // const userId = new Types.ObjectId(req.params.id);
        const { userId } = options ?? {}
        const isValidUser = await User.findById(userId).select("_id")

        if (!isValidUser) {
            throw new ApiError(404, 'User not found')
        }
        const [user] = await User.aggregate<IGetUserById>([
            { $match: { _id: userId } },
            ...(createLookupPipeline({
                from: "usersubscriptions",
                localField: "_id",
                foreignField: "userId",
                unwind: true,
                as: "subscription",
                pipeline: [
                    {
                        $match: {
                            status: "active"
                        }
                    },
                    ...(createLookupPipeline({
                        from: "plandetails",
                        localField: "planId",
                        as: "planDetails",
                        unwind: true,
                        preserveNull: false

                    }))
                ]
            })),

            // Lookup for identity verification
            ...(createLookupPipeline({
                from: "identityverifications",
                localField: "_id",
                foreignField: "user",
                unwind: true,
                as: "identityVerification",
                pipeline: [
                    ...(createFileLookupPipeline({
                        localField: "documentFrontUrl",
                        unwind: true,
                    })),
                    ...(createFileLookupPipeline({
                        localField: "documentBackUrl",
                        unwind: true,

                    })),
                    ...(createFileLookupPipeline({
                        localField: "selfieImage",
                        unwind: true,

                    })),
                    ...(createLookupPipeline({
                        from: "users",
                        localField: "user",
                        foreignField: "_id",
                        unwind: true,
                        pipeline: [
                            {
                                $project: {
                                    firstName: 1,
                                    role: 1
                                }
                            },
                        ],
                    }))
                ]
            })),


            ...(createFileLookupPipeline({
                localField: "profile_img",
                unwind: true,
            })),

            // Lookup for company detail
            ...(createLookupPipeline({
                from: "companyprofiles",
                localField: "company_detail",
                unwind: true,
                pipeline: [
                    ...(createFileLookupPipeline({
                        localField: "companyLogo",
                        unwind: true,
                    })),
                    ...(createFileLookupPipeline({
                        localField: "documentUrl",
                        unwind: true,
                    })),

                ]
            })),

            {
                $project: {
                    password: 0,
                    resetPasswordToken: 0,
                    resetPasswordExpire: 0,
                    __v: 0,
                    "subscription.__v": 0,
                    "subscription.planDetails.__v": 0,
                    "identityVerification.__v": 0,
                    "identityVerification.documentFrontId": 0,
                    "identityVerification.documentBackId": 0,
                    "identityVerification.selfieImageId": 0,
                    "identityVerification.metadata": 0,
                    "identityVerification.verifiedAt": 0,
                    "identityVerification.createdAt": 0,
                    "identityVerification.reason": 0,

                },
            },
        ]);

        return user;
        // return res.sendApiResponse({
        //     data: user,
        //     raw: true
        // })

    }

    async updateUserByAdmin(options: { userId: MongoObjectId, payload: any }) {
        const { userId, payload } = options ?? {}
        // const user = await User.findById(req?.params?.id).select("-password");
        const user = await User.findById(userId).select("-password");

        if (!user) {
            throw new ApiError(404, "user not found")
        }

        // if (req.user!.role !== "admin") {
        //     delete req.body.role;
        // }
        // let profile_img = req.body.profile_img
        let profile_img = payload.profile_img


        if (profile_img) {
            profile_img = validateObjectId(profile_img)
        }
        Object.assign(user, { ...payload, profile_img });
        await user.save();

        return user;
        // res.json(user);

    }

    async deleteUserByAdmin(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}
        // const user = await User.findById(req?.params?.id);
        const user = await User.findById(userId);

        if (!user) {
            throw new ApiError(404, "User not found")

        }

        // if (
        //     req.user!.id !== (user!._id as unknown as string).toString() &&
        //     req.user!.role !== "admin"
        // ) {
        //     res.status(403).json({ error: "Not authorized" });
        //     return;
        // }

        await User.deleteOne({ _id: userId });
        // res.json({ message: "User deleted successfully" });

    }

    async statusChangeUserByIdAdmin(
        options: { userId: MongoObjectId }
    ) {
        const { userId } = options ?? {}

        const user = await User.findById(userId).select("status email");

        if (!user) {
            throw new NotFoundError("No User found to update status")
        }

        const newStatus = user.status === "active" ? "inactive" : "active";

        await User.updateOne(
            { _id: userId },
            {
                $set: { status: newStatus },
                $unset: {
                    devices: 1
                }
            }
        );

        notifyHubService.notify(["email"], {
            email: {
                destination: user.email,
                type: newStatus === "active" ? "ACCOUNT_REACTIVATED" : "ACCOUNT_SUSPENDED",
                replacements: {
                    userName: user.firstName,
                    userEmail: user.email,
                }
            }
        })

        return {
            message:
                newStatus === "active"
                    ? "User activated successfully"
                    : "User deactivated successfully",
            status: newStatus,
        }
    }

    async getAllUsers(options: { query: any, adminUserId: MongoObjectId }) {
        const { query, adminUserId } = options ?? {}

        const {
            page = 1,
            limit = 10,
            searchTerm = "",
            role = "",
            // status = "",
            sortKey = "createdAt",
            sortOrder = "desc",
            isVerified = ""
        } = query;

        const adminId = adminUserId

        const matchStage: any = {
            _id: { $ne: adminId },
            role: { $ne: "admin" },
        };

        // Filters
        if (role && ["buyer", "seller"].includes(role as string)) {
            matchStage.role = role;
        }
        // if (status && ["active", "inactive"].includes(status as string)) {
        //     matchStage.status = status;
        // }
        if (isVerified && ["true", "false"].includes(isVerified as string)) {
            matchStage.isVerified = isVerified === "true";
        }
        // console.log({ matchStage })
        // Search Conditions
        const searchConditions: any[] = [];

        if (typeof searchTerm === "string" && searchTerm.trim()) {
            const regex = new RegExp(searchTerm.trim(), "i");
            const regexPattern = searchTerm.trim(); // plain string for $regexMatch

            searchConditions.push(
                { firstName: { $regex: regex } },
                { lastName: { $regex: regex } },
                { email: { $regex: regex } },
                { phone: { $regex: regex } },
                {
                    $expr: {
                        $regexMatch: {
                            input: { $concat: ["$firstName", " ", "$lastName"] },
                            regex: regexPattern,
                            options: "i",
                        },
                    },
                }
            );
        }

        // Aggregation Pipeline
        const pipeline: PipelineStage[] = [{ $match: matchStage }];

        if (searchConditions.length) {
            pipeline.push({ $match: { $or: searchConditions } });
        }

        pipeline.push(...(createLookupPipeline({
            from: "identityverifications",
            localField: "_id",
            foreignField: "user",
            unwind: true,
            as: "identityVerification",
            pipeline: [
                ...(createFileLookupPipeline({
                    localField: "selfieImage",
                    unwind: true
                }))
            ],
            lookupProject: {
                user: 1,
                selfieImage: 1,
                status: 1,
                updatedAt: 1
            },
            rootProject: {
                notify_setting: 0
            }
        })))


        pipeline.push({
            $addFields: {
                fullName: { $toLower: { $concat: ["$firstName", " ", "$lastName"] } },
            },
        });

        pipeline.push(...createFileLookupPipeline({
            localField: "profile_img",
            unwind: true,
        }))



        const sortField =
            sortKey === "fullName"
                ? "fullName"
                : sortKey === "kycUpdatedAt"
                    ? "identityVerification.updatedAt"
                    : (sortKey || "identityVerification.updatedAt");
        const sortDirection = sortOrder === "asc" ? 1 : -1;

        const sortObj: Record<string, 1 | -1> = {};
        sortObj[sortField as string] = sortDirection as 1 | -1;

        const data = await User.paginate(pipeline, {
            page,
            perPage: limit,
            sort: sortObj,

        })
        return data;


    }

    async updateMyProfile(options: { userId: MongoObjectId, payload: any }) {
        const { userId, payload } = options ?? {}

        await withMongoTransaction(async (session) => {
            const user = await User
                .findById(userId)
                .select("sellerVerificationStatus isVerified role")
                .session(session);

            if (!user) {
                throw new ApiError(403, "Unauthorized or admin not found")
            }
            const finalPayload: any = {
                firstName: payload.firstName,
                lastName: payload.lastName,
                languages: payload.languages,
                secondaryPhone: payload.secondaryPhone,
                address: payload.address,
                profile_img: payload.profile_img
            };

            const canUpdatePhone =
                (user.role === "buyer" && !user.isVerified) ||
                (user.role === "seller" &&
                    user.sellerVerificationStatus !== "approved");

            if (canUpdatePhone && payload.phone) {
                finalPayload.phone = payload.phone;
            }
            await User.updateWithFileSync({
                id: userId,
                session,
                updatePayload: {
                    $set: finalPayload
                },
                uploadedBy: userId
            })

        })

    }
}

export const userService = new UserService();
