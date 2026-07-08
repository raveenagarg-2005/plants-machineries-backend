import { FilterQuery } from "mongoose";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { IBaseMachinery, IPopulatedMachinery, Machinery } from "../models/machinery/machinery.model";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { validateObjectId, withMongoTransaction } from "../../../utils/mongo.helper";
import { MachineryUpdateDto, MachineryUpdateReviewDto, MachineryUpdateStatusQueryDto } from "../dto/machinery.update.dto";
import { IQueryOptions } from "../../../types/express";
import { IBaseMachineryUpdate, MachineryUpdateModel } from "../models/machinery-update/machinery.update.model";

import { FileModel } from "../../file/model/file.model";
import { notifyHubService } from "../../notification/services/notification.notify.service";
import { createFileLookupPipeline, createLookupPipeline } from "../../../helper/pipeline/pipeline.builder.helper";
import { ENV } from "@/config/env.config";
import { User } from "@/features/user/models/user/user.model";
import { RootFilterQuery } from "mongoose";
import { IInternalPaginationMeta } from "@/features/pagination/types/pagination.types";




class MachineryUpdateServiceClass {
    private get currentDate() {
        return new Date();
    }

    //seller
    async getMachineryUpdateForPrefillContext(
        options: {
            machineryId: MongoObjectId,
            userId: MongoObjectId
        }
    ) {
        const { machineryId, userId } = options;

        const machinery = await Machinery.findOne({
            _id: machineryId,
            seller: userId,
        })
            .populate("images thumbnail")
            .select("_id title price images videos documents thumbnail")
            .lean<IPopulatedMachinery>();

        if (!machinery) {
            throw new ApiError(404, "No machinery found to place update request");
        }

        const prefill = {
            machineryId: machinery._id,
            machineryUpdateId: null,
            machineryDetails: {
                _id: machinery._id,
                title: machinery.title
            },
            price: machinery.price,
            images: machinery.images ?? [],
            videos: machinery.videos ?? [],
            thumbnail: machinery.thumbnail ?? null,
            applicationSubmittedAt: null,
            verificationStatus: null,
            changedFields: null,
            rejectedReason: null,
            rejectedAt: null,
            verifiedAt: null,
            rejectedFields: null,
        };
        const machineryUpdate = await MachineryUpdateModel
            .findOne({ machineryId })
            .populate("images thumbnail")
            .sort({ createdAt: -1 })
            .lean();

        if (
            machineryUpdate &&
            (machineryUpdate.verificationStatus === "pending" ||
                machineryUpdate.verificationStatus === "rejected")
        ) {

            const { changedFields } = machineryUpdate
            return {
                ...prefill,
                machineryUpdateId: machineryUpdate._id,
                price: changedFields.includes("price") ? machineryUpdate.price : (machinery.price || null),
                images: changedFields.includes("images") ? machineryUpdate.images : (machinery.images || null),
                videos: changedFields.includes("videos") ? machineryUpdate.videos : (machinery.videos || null),
                thumbnail: changedFields.includes("thumbnail") ? machineryUpdate.thumbnail : (machinery.thumbnail || null),
                applicationSubmittedAt: machineryUpdate.applicationSubmittedAt ?? null,
                verificationStatus: machineryUpdate.verificationStatus,
                changedFields: machineryUpdate.changedFields ?? null,
                rejectedReason: machineryUpdate.rejectedReason ?? null,
                rejectedAt: machineryUpdate.rejectedAt ?? null,
                verifiedAt: machineryUpdate.verifiedAt ?? null,
                rejectedFields: machineryUpdate.rejectedFields ?? null,
            };
        }

        return prefill;
    }

    async postMachineryUpdate(options: {
        machineryId: MongoObjectId,
        userId: MongoObjectId
        payload: MachineryUpdateDto
    }) {
        const { machineryId, userId, payload } = options;

        let machineryThumbnailId: MongoObjectId | string = ""

        const machineryUpdateDoc = await withMongoTransaction(async (session) => {

            const machinery = await Machinery.findOneAndUpdate(
                {
                    _id: machineryId,
                    seller: userId,
                    status: "active",
                    visibility: "published",
                    hasPendingUpdates: false
                },
                { $set: { hasPendingUpdates: true } },
                { new: true, session }
            )
                .select("_id thumbnail")
                .lean();

            if (!machinery) {
                throw new ApiError(
                    404,
                    "Machinery must be active, published, and not already under review."
                );
            }

            if (machinery.thumbnail) {
                machineryThumbnailId = machinery.thumbnail
            }

            const updatePayload = {
                ...payload,
                machineryId,
                thumbnail: payload.thumbnail ?? undefined
            }

            const [createdUpdate] = await MachineryUpdateModel.insertWithFileSync({
                insertPayload: [updatePayload],
                session,
                uploadedBy: userId
            });

            return createdUpdate;
        });

        const thumbnail = await FileModel.findById(machineryThumbnailId).select('path')
        notifyHubService.notifyAllAdmins({
            title: "New Machinery Update Request",
            message: "A user has requested an update for the machinery.",
            senderId: userId,
            moduleType: "MachineryUpdate",
            moduleRefId: machineryUpdateDoc._id,
            click_link: `/admin/machinery-update-requests?status=all`,
            image: thumbnail?.path || ""
        });

        notifyHubService.notify(["in-app"], {
            inApp: {
                recipientId: userId,
                title: "Update Request Submitted",
                message: "Your machinery update request has been submitted successfully.",
                moduleType: "MachineryUpdate",
                moduleRefId: machineryUpdateDoc._id,
                click_link: `/user-panel/machinery/${machineryId}/updates`,
                image: thumbnail?.path || ""
            }
        });

        return machineryUpdateDoc;
    }

    //common
    async getMachineryUpdateRequests(options: {
        userId: MongoObjectId,
        machineryId?: MongoObjectId,
        queryOptions: IQueryOptions,
        queryFilter: MachineryUpdateStatusQueryDto
        pageAttribute: IInternalPaginationMeta,
    }) {
        const { queryOptions, pageAttribute, queryFilter, userId } = options;
        const { status } = queryFilter;
        const { search, sort } = queryOptions;
        const { sortDirection, sortField } = sort;
        const { page, limit } = pageAttribute;

        // const skip = (page - 1) * limit;
        const machineryId = validateObjectId(options?.machineryId || queryFilter?.machineryId, false)
        const matchStage: FilterQuery<IBaseMachineryUpdate> = {};
        if (status !== "all") {
            matchStage.verificationStatus = status;
        }
        let machineryDetails;

        if (machineryId) {
            const user = await User.findById(userId)
                .select("role")
                .lean();

            if (!user) {
                throw new ApiError(403, "No user found to fulfill this request.");
            }


            const machineryQuery: RootFilterQuery<IBaseMachinery> = {
                _id: machineryId,
            };

            if (user.role !== "admin") {
                machineryQuery.seller = userId;
            }

            const machineryDetailsData = await Machinery.findOne(machineryQuery)
                .select("title price thumbnail")
                .populate('thumbnail')
                .lean();

            machineryDetails = machineryDetailsData;

            matchStage.machineryId = machineryId;
        }

        const pipeline: any[] = [
            { $match: matchStage },
            ...(createFileLookupPipeline({
                localField: "thumbnail",
                unwind: true
            })),
            ...(createFileLookupPipeline({
                localField: "images",
                unwind: false
            })),
            ...(createLookupPipeline({
                from: "machinery",
                localField: "machineryId",
                foreignField: "_id",
                unwind: true,
                pipeline: [
                    ...(createFileLookupPipeline({
                        localField: "thumbnail",
                        unwind: true
                    })),
                    {
                        $project: {
                            title: 1,
                            thumbnail: 1,
                            modelNo: 1,
                            modelYear: 1,
                            condition: 1,
                            price: 1,
                            location: 1,
                            listings: 1,
                            isInspected: 1,
                            isVerifiedSellerItem: 1,
                        },
                    },
                ],
                as: "machineryDetails",
            },)),
        ];


        if (search?.searchTerm) {
            pipeline.push({
                $match: {
                    $or: [
                        {
                            "machineryDetails.title": {
                                $regex: search.searchTerm,
                                $options: "i",
                            },
                        },
                        {
                            "machineryDetails.modelNo": {
                                $regex: search.searchTerm,
                                $options: "i",
                            },
                        },
                        {
                            "machineryDetails.location": {
                                $regex: search.searchTerm,
                                $options: "i",
                            },
                        },
                    ],
                },
            });
        }


        // pipeline.push({
        //     $sort: {
        //         [sortField || "createdAt"]: sortDirection,
        //     },
        // });


        // pipeline.push(
        //     { $skip: skip },
        //     { $limit: limit }
        // );

        const data = await MachineryUpdateModel.paginate(pipeline, {
            page,
            perPage: limit,
            sort: { [sortField || "createdAt"]: sortDirection }
        })

        return {
            data,
            meta: { machineryDetails }
        }
        // const countPipeline = pipeline.filter(
        //     stage => !("$skip" in stage) && !("$limit" in stage) && !("$sort" in stage)
        // );

        // countPipeline.push({ $count: "total" });

        // const [data, countResult] = await Promise.all([
        //     MachineryUpdateModel.aggregate(pipeline),
        //     MachineryUpdateModel.aggregate(countPipeline),
        // ]);

        // const totalCount = countResult[0]?.total || 0;


        // return {
        //     data,
        //     limit,
        //     totalCount,
        //     machineryDetails
        // };
    }

    //admin
    async verifyMachineryUpdateById(options: {
        updateId: MongoObjectId
        adminUserId: MongoObjectId,
        payload: MachineryUpdateReviewDto
    }) {
        const { updateId, payload, adminUserId } = options;
        const { verificationStatus } = payload;

        let notificationData: any | null = null;
        let thumbnailId: any;
        let customerUserId: any;

        await withMongoTransaction(async (session) => {

            const pendingUpdate = await MachineryUpdateModel.findOne({
                _id: updateId,
                verificationStatus: "pending",
            }).session(session);

            if (!pendingUpdate) {
                throw new ApiError(404, "No pending update found for this machinery.");
            }

            const machinery = await Machinery.findById(pendingUpdate.machineryId)
                .select("_id seller thumbnail")
                .lean()
                .session(session);

            if (!machinery) {
                throw new ApiError(404, "Machinery not found.");
            }

            customerUserId = machinery.seller;
            thumbnailId = machinery.thumbnail;

            const updateSetPayload: Record<string, unknown> = {
                verificationStatus,
            };

            const machinerySetPayload: Record<string, unknown> = {
                hasPendingUpdates: false
            };

            if (verificationStatus === "approved") {
                updateSetPayload.verifiedAt = this.currentDate;

                const allowedFields = ["price", "thumbnail", "images", "videos"];

                pendingUpdate.changedFields.forEach((field) => {
                    if (allowedFields.includes(field)) {
                        machinerySetPayload[field] = pendingUpdate[field];
                    }
                });

                notificationData = {
                    title: "Machinery Update Approved",
                    message: "Your machinery update request has been approved and is now live.",
                    recipientId: customerUserId,
                    senderId: adminUserId,
                    moduleType: "MachineryUpdate",
                    moduleRefId: pendingUpdate._id,
                    click_link: `/user-panel/machinery-update-logs/${machinery._id}`,
                    image: ""
                };

            } else if (verificationStatus === "rejected") {

                updateSetPayload.rejectedAt = this.currentDate;
                updateSetPayload.rejectedReason = payload.rejectedReason;
                updateSetPayload.rejectedFields = payload.rejectedFields;

                notificationData = {
                    title: "Machinery Update Rejected",
                    message: `Your machinery update request was rejected. Reason: ${payload.rejectedReason || "Please review and resubmit."}`,
                    recipientId: customerUserId,
                    senderId: adminUserId,
                    moduleType: "MachineryUpdate",
                    moduleRefId: pendingUpdate._id,
                    click_link: `${ENV.CLIENT_URL}/user-panel/machinery-update-logs/${machinery._id}`,
                    image: ""
                };

            } else {
                throw new ApiError(400, "Invalid verification status.");
            }

            await Machinery.updateWithFileSync({
                id: pendingUpdate.machineryId,
                session,
                updatePayload: machinerySetPayload,
                uploadedBy: customerUserId
            });

            await MachineryUpdateModel.updateOne(
                { _id: updateId },
                { $set: updateSetPayload },
                { runValidators: true, session }
            );
        });

        setImmediate(async () => {
            let thumbnailPath = "";

            if (thumbnailId) {
                const file = await FileModel.findById(thumbnailId).select("path").lean();
                thumbnailPath = file?.path || "";
            }

            if (notificationData) {
                notificationData.image = thumbnailPath;
                notifyHubService.notify(["in-app"], { inApp: notificationData });
            }
        });
    }



}



export const machineryUpdateService = new MachineryUpdateServiceClass()