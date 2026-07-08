import { ENV } from "@/config/env.config";
import { MACHINERY_MODEL_ENUMS } from "../models/machinery/machinery.model.enum";
import { FilterQuery, Types } from "mongoose";
import { ApiError, ForbiddenError, NotFoundError } from "@/helper/error-handler/ApiError";
import { withMongoTransaction } from "@/utils/mongo.helper";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { AuctionDetailsModel } from "@/features/auction/models/auction/auction.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { IBaseMachinery, IPopulatedMachinery, Machinery } from "../models/machinery/machinery.model";
import { User } from "@/features/user/models/user/user.model";
import { machineryRepository } from "../repositories/machinery.repository";

class MachineryMangementService {

    async updateMachineryStatus(options: { machineryId: MongoObjectId, updatePayload: any }) {
        const { machineryId, updatePayload } = options ?? {}


        const { allowForListingStatus, rejectReason } = updatePayload


        if (!allowForListingStatus) {
            throw new ApiError(400, "allowForListingStatus is required")
        }

        if (allowForListingStatus === "rejected" && !rejectReason) {
            throw new ApiError(400, "rejectReason is required when status is rejected")
        }

        const updateQuery: FilterQuery<IBaseMachinery> = {
            $set: {
                allowForListingStatus,
                publishedAt: new Date(),
                isEditable: true,
                visibility:
                    allowForListingStatus === "approved"
                        ? MACHINERY_MODEL_ENUMS.VISIBILITY.PUBLISHED
                        : MACHINERY_MODEL_ENUMS.VISIBILITY.DRAFT,
            },
        };

        if (allowForListingStatus === "rejected") {
            updateQuery.$set.rejectReason = rejectReason;
        } else {
            updateQuery.$unset = {
                rejectReason: "",
            };
        }

        const updatedMachinery = await Machinery.findByIdAndUpdate(
            machineryId,
            updateQuery,
            { new: true, runValidators: true }
        ).lean();

        if (!updatedMachinery) {
            throw new ApiError(404, "Machinery not found")
        }

        const title =
            allowForListingStatus === "approved"
                ? "Your machinery listing has been approved"
                : "Your machinery listing has been rejected";

        const message =
            allowForListingStatus === "approved"
                ? "Congratulations! Your machinery is now live on the platform."
                : `Reason: ${rejectReason}`;

        notifyHubService.notify(["in-app"], {
            inApp: {
                title,
                message,
                recipientId: updatedMachinery.seller as unknown as Types.ObjectId,
                moduleType: "Machinery",
                moduleRefId: updatedMachinery._id as Types.ObjectId,
                // image: updatedMachinery.thumbnail ?? undefined, // Optional
                click_link: `${ENV.CLIENT_URL}/user-panel/view-product/${updatedMachinery._id}`,
            }
        })
        return updatedMachinery

    }

    async patchMakeOfferableAndAuction(options: { machineryId: MongoObjectId, updatePayload: any }) {

        const { machineryId, updatePayload } = options ?? {}
        // const { id } = req.params;
        // const { isMakeOfferable, isAuctionAllow, isPremium } = req.body;
        const { isMakeOfferable, isAuctionAllow, isPremium } = updatePayload ?? {};


        let listings = "";
        if (isPremium) listings = "premium";
        if (isMakeOfferable) listings = "buy_now";
        if (isAuctionAllow) listings = "auction";

        const machinery = await Machinery.findByIdAndUpdate(
            machineryId,
            {
                isMakeOfferable,
                isAuctionAllow,
                isPremium,
                listings,
            },
            { new: true, runValidators: true }
        ).lean();
        if (!machinery) {
            throw new ApiError(404, "machinery not found")

        }

        const flags: string[] = [];

        if (isMakeOfferable) {
            flags.push("Make Offer");
        }
        if (isAuctionAllow) {
            flags.push("Auction");
        }
        if (isPremium) {
            flags.push("Premium listing");
        }

        const message =
            flags.length > 0
                ? `${flags.join(", ")} updated successfully.`
                : "Machinery details updated successfully.";

        return { machinery, message }
        // res.json({
        //     message,
        //     status: "success",
        //     data: machinery,
        // });
    }

    async updateMachinerySuspensionStatus(options: { machineryId: MongoObjectId, updatePayload: any }) {
        const { machineryId, updatePayload } = options ?? {}
        const { isActive } = updatePayload;

        const isSuspended = !isActive
        if (typeof isActive !== "boolean") {
            throw new ApiError(400, "isActive must be a boolean value")

        }
        const updatedMachinery = await withMongoTransaction(async (session) => {
            const machinery = await Machinery.findById(machineryId).session(session);

            if (!machinery) {
                throw new ApiError(404, "Machinery not found");
            }

            if (machinery.visibility === MACHINERY_MODEL_ENUMS.VISIBILITY.DRAFT) {
                throw new ApiError(
                    403,
                    "Cannot enable or disable a draft machinery listing."
                );
            }
            if (machinery.availability === "sold") {
                throw new ForbiddenError("This machinery has already been sold and its status cannot be changed.");
            }

            if (machinery?.auctionApprovalStatus === "approved") {
                throw new ForbiddenError(
                    "Machinery status cannot be changed once the associated auction has been approved."
                );
            }

            const { updatedMachinery } = await machineryRepository.updateMachinerySuspensionStatus({
                isSuspended,
                machineryId,
                session
            })
            return updatedMachinery;
        })

        if (!updatedMachinery) {
            throw new ApiError(404, "Machinery not found after update");
        }


        const title = isActive
            ? "Your machinery listing has been activated"
            : "Your machinery listing has been deactivated";

        const message = isActive
            ? "Your machinery listing is now active and visible to buyers."
            : "Your machinery listing has been temporarily deactivated by the admin.";

        notifyHubService.notify(["in-app"], {
            inApp: {
                title,
                message,
                recipientId: updatedMachinery.seller as unknown as Types.ObjectId,
                moduleType: "Machinery",
                moduleRefId: updatedMachinery._id as Types.ObjectId,
                // image: updatedMachinery.thumbnail ?? undefined,
                click_link: `${ENV.CLIENT_URL}/user-panel/view-product/${updatedMachinery._id}`,
            }
        })
        return updatedMachinery


    };

    async createSellerMachinery(options: {
        sellerUserId: MongoObjectId,
        payload: any
    }) {
        const { sellerUserId, payload } = options ?? {}

        const seller = await User.findById(sellerUserId).select('role company_detail')

        if (!seller) {
            throw new ApiError(404, "Seller not found can not able to create a machinery.")
        }
        const createPayload = {
            ...payload,
            images: payload?.images ?? [],
            thumbnail: payload?.thumbnail,
            seller: sellerUserId,
            companyProfileId: seller?.company_detail,
            sellerLastEditedAt: new Date()
        };
        if (createPayload.condition === MACHINERY_MODEL_ENUMS.CONDITION.NEW) {
            delete createPayload.runningType;
            delete createPayload.kilometers;
            delete createPayload.hours;
        } else {
            if (createPayload.runningType === MACHINERY_MODEL_ENUMS.RUNNING_TYPE.KM) {
                delete createPayload.hours;
            } else if (createPayload.runningType === MACHINERY_MODEL_ENUMS.RUNNING_TYPE.HOURS) {
                delete createPayload.kilometers;
            } else {
                delete createPayload.kilometers;
                delete createPayload.hours;
            }
        }

        const [machinery] = await withMongoTransaction(async (session) => {
            return await Machinery.insertWithFileSync({
                insertPayload: [createPayload],
                session,
                uploadedBy: sellerUserId,
            });
        });

        const populatedMachinery = await Machinery.findOne({
            _id: machinery._id,
            seller: sellerUserId
        })
            .populate("seller thumbnail images", "firstName lastName email path") // Only name, or more if needed
            .lean<IPopulatedMachinery>();

        notifyHubService.notifyAllAdmins({
            title: "New Machinery Pending Review",
            message: `A new machinery "${machinery.title}" has been submitted and is waiting for approval.`,
            moduleRefId: machinery._id as MongoObjectId,
            senderId: sellerUserId ? sellerUserId : undefined,
            moduleType: "Machinery",
            image: populatedMachinery?.thumbnail?.path,
            click_link: `${ENV.CLIENT_URL}/admin/machinery-requests`,
        });

        notifyHubService.notify(["in-app"], {
            inApp: {
                recipientId: sellerUserId,
                title: "Listing Submitted for Review",
                message: `Your machinery "${machinery.title}" has been submitted successfully and is under admin review.`,
                moduleRefId: machinery._id as MongoObjectId,
                moduleType: "Machinery",
                image: populatedMachinery?.thumbnail?.path,
                click_link: `${ENV.CLIENT_URL}/user-panel/my-machinery?status=pending`,
            }
        })
        return machinery

    }

    async updateSellerMachinery(options: {
        sellerUserId: MongoObjectId,
        machineryId: MongoObjectId,
        payload: any
    }) {
        const { sellerUserId, payload = {}, machineryId } = options ?? {}

        const allowedFields = [
            "title",
            "description",
            "details",
            "condition",
            "hours",
            "unitsType",
            "units",
            "price",
            "images",
            "thumbnail",
            "features",
            "modelNo",
            "modelYear",
            "sku",
            "serialNo",
            "location",
            "category",
            "subCategory",
            "brand",
            "seller",
            "videos",
            "isPremium",
            "isMakeOfferable",
            "listings",
            "runningType",
            "kilometers",
        ];

        const auction = await AuctionDetailsModel.findOne({ machinery: machineryId });

        if (auction && auction.approvedByAdmin !== "rejected") {
            throw new ApiError(400, "This machinery cannot be updated while an auction is active or under approval");
        }

        const filteredData: Record<string, any> = {};
        for (const key of allowedFields) {
            if (key in payload) {
                filteredData[key] = payload[key];
            }
        }

        const machinery = await Machinery.findOne({
            seller: sellerUserId,
            _id: machineryId,
        })
            .select("title status allowForListingStatus visibility thumbnail images");

        if (!machinery) {
            throw new ApiError(404, "No machinery found");
        }

        if (machinery.allowForListingStatus === "pending") {
            throw new ApiError(
                403,
                "You cannot update this listing while it is under review by the support team.",
            );
        }

        let updatedPayload: Record<string, unknown> = {};
        let unsetFields: Record<string, ""> = {};

        const now = new Date();
        switch (machinery.visibility) {
            case "draft": {
                updatedPayload = {
                    ...filteredData,
                    status: MACHINERY_MODEL_ENUMS.STATUS.ACTIVE,
                    visibility: MACHINERY_MODEL_ENUMS.VISIBILITY.DRAFT,
                    availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.AVAILABLE,
                    sellerLastEditedAt: now
                };
                if (machinery.allowForListingStatus == "rejected") {
                    updatedPayload.allowForListingStatus = "pending";
                }

                if (updatedPayload.condition === MACHINERY_MODEL_ENUMS.CONDITION.NEW) {
                    delete updatedPayload.runningType;
                    delete updatedPayload.kilometers;
                    delete updatedPayload.hours;
                    unsetFields = { runningType: "", kilometers: "", hours: "" };
                } else {
                    if (updatedPayload.runningType === MACHINERY_MODEL_ENUMS.RUNNING_TYPE.KM) {
                        delete updatedPayload.hours;
                        unsetFields = { hours: "" };
                    } else if (updatedPayload.runningType === MACHINERY_MODEL_ENUMS.RUNNING_TYPE.HOURS) {
                        delete updatedPayload.kilometers;
                        unsetFields = { kilometers: "" };
                    } else {
                        delete updatedPayload.kilometers;
                        delete updatedPayload.hours;
                        unsetFields = { kilometers: "", hours: "" };
                    }
                }

                break;
            }
            case "published": {
                updatedPayload = {
                    title: filteredData.title,
                    listings: filteredData.listings,
                    description: filteredData.description,
                    isMakeOfferable: filteredData.isMakeOfferable,
                    isPremium: filteredData.isPremium,
                    sellerLastEditedAt: now
                }
            }
        }

        await withMongoTransaction(async (session) => {

            await Machinery.updateWithFileSync({
                id: machineryId,
                session,
                updatePayload: updatedPayload,
                uploadedBy: sellerUserId
            })

            if (Object.keys(unsetFields).length > 0) {
                await Machinery.updateOne(
                    { _id: machineryId },
                    { $unset: unsetFields },
                    { session }
                );
            }

        });

        if (machinery.visibility === "draft") {
            notifyHubService.notifyAllAdmins({
                title: "Machinery Re-Submitted for Review",
                message: `A previously rejected machinery "${machinery.title}" has been updated and re-submitted for review.`,
                moduleRefId: machinery._id as MongoObjectId,
                senderId: sellerUserId ? sellerUserId : undefined,
                moduleType: "Machinery",
                click_link: `${ENV.CLIENT_URL}/admin/machinery-update-requests?status=pending`,
            });

            notifyHubService.notify(["in-app"], {
                inApp: {
                    recipientId: sellerUserId,
                    title: "Update Submitted for Re-Review",
                    message: `Your machinery "${machinery.title}" has been updated and re-submitted for admin review.`,
                    moduleRefId: machinery._id as MongoObjectId,
                    moduleType: "Machinery",
                    click_link: `${ENV.CLIENT_URL}/user-panel/my-machinery?status=pending`,
                }
            })

        }
    }
    async markSellerMachineryAsSold(options: {
        sellerUserId: MongoObjectId,
        machineryId: MongoObjectId,
    }) {
        const { sellerUserId, machineryId } = options ?? {}
        const machinery = await Machinery.findOne({
            seller: sellerUserId,
            _id: machineryId,
            allowForListingStatus: MACHINERY_MODEL_ENUMS.ALLOW_FOR_LISTING_STATUS.APPROVED,

        }).select("availability status auction");

        if (!machinery) {
            throw new NotFoundError("No machinery found");
        }
        if (machinery.status === "suspended") {
            throw new ForbiddenError("Suspended machinery cannot be marked as sold.");
        }
        if (machinery.auction) {
            throw new ForbiddenError("Machinery listed for auction cannot be marked as sold manually.")
        }

        await Machinery.updateOne({ _id: machineryId }, {
            $set: {
                availability: MACHINERY_MODEL_ENUMS.AVAILABILITY.SOLD,
            }
        })
    }
}



export const machineryMangementService = new MachineryMangementService();
