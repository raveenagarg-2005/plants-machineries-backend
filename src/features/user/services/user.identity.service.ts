import { ApiError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { isValidDocumentType } from "@/utils/helper";
import { IdentityVerificationModel, IIdentity, IPopulatedIdentity } from "../models/identity/identity.model";
import { withMongoTransaction } from "@/utils/mongo.helper";
import { User } from "../models/user/user.model";
import { IBaseFile } from "@/features/file/model/file.model";
import { ENV } from "@/config/env.config";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";



class IdentityService {

    async submitIdentityForm(options: { userId: MongoObjectId, payload: any }) {
        const { userId, payload } = options ?? {}

        const { country, documentType, unique_id_no, metadata = {} } = payload ?? {};
        if (!country || !documentType || !unique_id_no) {
            throw new ApiError(
                400,
                "country, documentType, and unique_id_no are required",
            );
        }

        if (!isValidDocumentType(country, documentType)) {
            throw new ApiError(400, "Invalid document type for country");
        }

        // 🔹 Parallel DB reads (optimization)
        const [existingUniqueId, existing] = await Promise.all([
            IdentityVerificationModel.findOne({
                unique_id_no,
                user: { $ne: userId },
            }).lean(),
            IdentityVerificationModel.findOne({ user: userId }),
        ]);

        if (existingUniqueId) {
            throw new ApiError(
                400,
                "This Unique ID number is already in use. Please provide a different one.",
            );
        }

        const updateData: Partial<IIdentity> = {
            country,
            documentType,
            unique_id_no,
            user: userId,
            documentFrontUrl: payload.documentFrontUrl,
            documentBackUrl: payload.documentBackUrl,
            selfieImage: payload.selfieImage,
            metadata
        };

        const identity = await withMongoTransaction(async (session) => {
            if (existing) {
                return await withMongoTransaction(async (session) => {
                    return await IdentityVerificationModel.updateWithFileSync(
                        {
                            filter: {
                                user: userId,
                            },
                            id: null,
                            session,
                            updatePayload: { $set: { ...updateData, status: "pending" } },
                            uploadedBy: userId
                        },

                    )
                });
            } else {
                const [identity] = await IdentityVerificationModel.insertWithFileSync(
                    {
                        session,
                        insertPayload: [{ ...updateData, status: "pending" }],
                        uploadedBy: userId
                    },

                )
                await User.updateOne({ _id: userId }, { $set: { identity_doc_id: identity?._id } }, { session })
                return identity;
            }

        })

        // 🔹 Notify admins (single logic block)
        const senderUser = await User.findById(userId)
            .select("firstName profile_img")
            .populate<{ profile_img: IBaseFile }>("profile_img");

        notifyHubService.notifyAllAdmins({
            title: existing
                ? "Identity Verification Resubmission"
                : "New Identity Verification Submitted",
            message: existing
                ? `User "${senderUser?.firstName || "A user"}" has updated and resubmitted their identity verification details for review.`
                : `User "${senderUser?.firstName || "A user"}" submitted a new identity verification request.`,
            moduleType: "IdentityVerification",
            moduleRefId: identity!._id,
            senderId: userId,
            image: senderUser?.profile_img?.path,
            click_link: `${ENV.ADMIN_CLIENT_URL}/admin/user/${userId}`,
        });

        return {
            statusCode: existing ? 200 : 201,
            data: identity,
            message: existing
                ? "Identity verification updated successfully"
                : "Identity verification created successfully",
        }

    }
    // GET /api/identity-verification
    async getMyIdentityForm(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}

        const record = await IdentityVerificationModel.findOne({ user: userId })
            .populate("documentFrontUrl documentBackUrl selfieImage", "_id path fileMeta")
            .lean<IPopulatedIdentity>();

        if (!record) {
            throw new ApiError(404, "No verfication record found");
        }
        return record;

    }

    async verifyIdentifyForm(options: { payload: any, verificationId: MongoObjectId }) {
        const { payload, verificationId } = options ?? {}
        // const { status, rejectReason } = req.body;
        const { status, rejectReason } = payload ?? {}

        // const { id } = req.params;
        const record = await IdentityVerificationModel.findById(verificationId);

        if (!record) {
            throw new NotFoundError("Verification record not found")
        }

        const user = await User.findById(record.user);

        record.status = status;
        if (status === "approved") {
            if (user) {
                user.isVerified = true;
                user.identity_doc_id = record._id;
                await user.save();
            }
        }

        if (status === "rejected")
            record.rejectReason = rejectReason || "Rejected by admin";
        else record.rejectReason = undefined;
        if (status === "approved") record.verifiedAt = new Date();
        else record.verifiedAt = undefined;
        await record.save();

        // 🔔 Send Notification to the user
        if (["approved", "rejected"].includes(status) && record.user) {
            const title =
                status === "approved"
                    ? "Your identity has been verified"
                    : "Your identity verification was rejected";

            const message =
                status === "approved"
                    ? "Your documents have been successfully verified. You now have access to all features."
                    : `Unfortunately, your identity verification could not be approved at this time.${record.rejectReason ? ` Reason: ${record.rejectReason}` : ""
                    } Please review the feedback and try again.`;

            notifyHubService.notify(["in-app"], {
                inApp: {
                    title,
                    message,
                    recipientId: record.user,
                    moduleType: "IdentityVerification",
                    moduleRefId: record._id,
                    // Optional, adjust based on model
                    click_link: `${ENV.CLIENT_URL}/profile`, // Adjust if you have a verification tab
                }
            })

        }


    }
}

export const identityService = new IdentityService();
