import { Machinery } from "../models/machinery/machinery.model";
import { User } from "@/features/user/models/user/user.model";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MachineryInquiryModel } from "../models/machinery-inquiry/machinery.inquiry.model";
import { notifyHubService } from "@/features/notification/services/notification.notify.service";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { ENV } from "@/config/env.config";


class MachineryInquiryService {
    // Create new inquiry (make-offer or availability)
    async createInquiry(options: { payload: any, }) {
        const { payload } = options ?? {}
        // const user_id = req.user?.id;
        // const {
        //     fullName,
        //     email,
        //     phoneNumber,
        //     country,
        //     mode_type,
        //     offerPrice,
        //     message,
        //     machinery_id,
        // } = req.body;

        const {
            fullName,
            email,
            phoneNumber,
            country,
            mode_type,
            offerPrice,
            message,
            machinery_id,
        } = payload ?? {}

        const machinery = await Machinery.findById(machinery_id)
            .select("seller")
            .lean();

        const seller = await User.findById(machinery?.seller).select(
            "email"
        );
        if (!seller) {
            throw new NotFoundError("No seller found")
        }
        if (seller?.email && email && seller.email === email) {
            const message = mode_type === "make-offer"
                ? "You cannot make an offer on your own machinery."
                : "You cannot request on your own machinery.";
            throw new ForbiddenError(message)

        }

        // Validate offer price for make-offer
        if (
            mode_type === "make-offer" &&
            (typeof offerPrice !== "number" || offerPrice <= 0)
        ) {
            throw new BadRequestError("Offer price must be a positive number.")
        }

        // Common match criteria
        const matchQuery = {
            email: email.toLowerCase(),
            // phoneNumber,
            machinery_id,
            mode_type,
            // buyer_id: user_id,
        };

        const updateData: any = {
            fullName,
            country,
            message,
            phoneNumber,
        };
        const isMakeOffer = mode_type === "make-offer";

        if (isMakeOffer) {
            updateData.offerPrice = offerPrice;
        }

        const updatedDoc = await MachineryInquiryModel.findOneAndUpdate(
            matchQuery,
            {
                $set: {
                    ...updateData,
                    ...(isMakeOffer && { offerPrice }),
                    updatedAt: new Date()
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        ).select("_id");


        const notificationTitle = isMakeOffer
            ? "New Offer Received"
            : "New Inquiry Received";

        const notificationMessage = isMakeOffer
            ? `You’ve received a new offer of ₹${offerPrice} on your machinery from ${fullName}.`
            : `You’ve received a new inquiry about your machinery from ${fullName}.`;


        notifyHubService.notify(["in-app"], {
            inApp: {
                title: notificationTitle,
                message: notificationMessage,
                recipientId: seller._id,
                moduleType: "MakeOfferAndAvailability",
                moduleRefId: updatedDoc._id as MongoObjectId,
                image: undefined,
                click_link: `${ENV.CLIENT_URL}/user-panel/received-offers/${machinery?._id}`,
            }
        })

        // return sendApiResponseHelper(res, {
        //     message: "Inquiry submitted successfully"
        // })


    }

    // Get all inquiries (admin)
    async getAllInquiries(options: { userId: MongoObjectId, modeType: string }) {
        const { modeType = "make-offer", userId } = options ?? {}

        const existedUser = await User.findById(userId);

        const filter = {
            email: existedUser?.email,
            mode_type: modeType,
        }

        const inquiries = await MachineryInquiryModel.find(filter)
            .sort({ updatedAt: -1 })
            .populate({
                path: "machinery_id",
                select: "title location price thumbnail",
                populate: {
                    path: "thumbnail",
                },
            });

        return inquiries;
    }

    async getSellerAllInquiries(options: {
        machineryId: MongoObjectId,
        modeType: string,
        page: any,
        limit: any
    }) {
        const { modeType = "make-offer", machineryId } = options ?? {}
        // const mode_type = req.query.mode_type || "make-offer";
        // const machineryId = req.params.machineryId as string | undefined;
        // const page = parseInt(req.query.page as string) || 1;
        // const limit = parseInt(req.query.limit as string) || 10;
        const page = parseInt(options.page) || 1;
        const limit = parseInt(options.limit as string) || 10;
        const skip = (page - 1) * limit;

        // Base query for mode_type
        const baseQuery: any = { mode_type: modeType, machinery_id: machineryId };

        const offers = await MachineryInquiryModel.find(baseQuery)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const totalCounts = await MachineryInquiryModel.countDocuments(
            baseQuery
        );
        const machinery = await Machinery.findById(offers[0]?.machinery_id).select("title -_id")

        return {
            totalCounts,
            currentPage: page,
            totalPages: Math.ceil(totalCounts / limit),
            offers,
            machinery
        }

    }

    // Get a single inquiry by ID
    async getInquiryById(options: { inquiryId: MongoObjectId }) {
        const { inquiryId } = options ?? {}
        // const { id } = req.params;
        const inquiry = await MachineryInquiryModel
            .findById(inquiryId)
            .lean();
        if (!inquiry) {
            throw new NotFoundError("Inquiry not found")
        }
        return inquiry;
        // res.status(200).json(inquiry);

    }

    // Delete an inquiry (admin or user)
    async deleteInquiry(options: { inquiryId: MongoObjectId }) {
        const { inquiryId } = options ?? {}
        // const { id } = req.params;
        const deleted = await MachineryInquiryModel.findByIdAndDelete(inquiryId);
        if (!deleted) {
            throw new NotFoundError("Inquiry not found")

        }
    }
}

export const machineryInquiryService = new MachineryInquiryService();
