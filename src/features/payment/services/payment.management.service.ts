import mongoose, { PipelineStage } from "mongoose";
import { PaymentModel } from "../models/payment.model";
import { BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";


class PaymentManagementService {
    async create(options: { payload: any }) {
        const { payload } = options ?? {}
        // const {
        //     userId,
        //     subscriptionId,
        //     stripePaymentIntentId,
        //     stripeSubscriptionId,
        //     amount,
        //     currency,
        //     status,
        //     paymentMethod,
        //     paymentPurpose,
        // } = req.body;

        // if (
        //     !userId ||
        //     !stripePaymentIntentId ||
        //     !amount ||
        //     !currency ||
        //     !status
        // ) {
        //     res.status(400).json({ message: "Missing required fields" });
        //     return;
        // }


        const {
            userId,
            subscriptionId,
            stripePaymentIntentId,
            stripeSubscriptionId,
            amount,
            currency,
            status,
            paymentMethod,
            paymentPurpose,
        } = payload ?? {}

        if (
            !userId ||
            !stripePaymentIntentId ||
            !amount ||
            !currency ||
            !status
        ) {
            throw new BadRequestError("Missing required fields")
        }


        const newPayment = await PaymentModel.create({
            userId,
            subscriptionId,
            stripePaymentIntentId,
            stripeSubscriptionId,
            amount,
            currency,
            status,
            paymentMethod,
            paymentPurpose,
        });
        return newPayment
        // res.status(201).json({ status: "success", data: newPayment });

    }

    async getAll(options: { queryFilter: any }) {

        const { queryFilter } = options ?? {}

        const {
            page = 1,
            limit = 10,
            searchTerm = "",
            status = "",
            userId = "",
            paymentPurpose = "",
        } = queryFilter ?? {}

        const sortKey = queryFilter?.sortKey || "createdAt"
        const sortOrder = queryFilter?.sortOrder || "desc"
        const sortDirection = sortOrder === "asc" ? 1 : -1;

        const matchStage: any = {};

        // Validate and add status filter
        if (
            typeof status === "string" &&
            status !== "all" &&
            status.trim() !== ""
        ) {
            matchStage.status = status;
        }

        // Validate and add userId filter
        if (userId) {
            matchStage.userId = new mongoose.Types.ObjectId(userId as string);
        }

        // Validate and add paymentPurpose filter (case-insensitive)
        if (typeof paymentPurpose === "string" && paymentPurpose.trim() !== "") {
            matchStage.paymentPurpose = {
                $regex: `^${paymentPurpose.trim()}$`,
                $options: "i",
            };
        }

        const pipeline: PipelineStage[] = [
            { $match: matchStage },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                email: 1,
                                firstName: 1,
                                lastName: 1,
                                phone: 1,
                                address: 1,
                                status: 1,
                                profile_img: 1,
                                userType: 1,
                                role: 1,
                            }
                        }
                    ],
                    as: "user",
                },
            },
            { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
        ];

        // Full-text search
        const searchConditions: any[] = [];
        if (typeof searchTerm === "string" && searchTerm.trim()) {
            const regex = new RegExp(searchTerm.trim(), "i");
            const regexPattern = searchTerm.trim();

            searchConditions.push(
                { stripePaymentIntentId: { $regex: regex } },
                { stripeSubscriptionId: { $regex: regex } },
                { currency: { $regex: regex } },
                { paymentMethod: { $regex: regex } },
                { paymentPurpose: { $regex: regex } }, // Still include in search
                { "user.email": { $regex: regex } },
                {
                    $expr: {
                        $regexMatch: {
                            input: {
                                $concat: [
                                    { $ifNull: ["$user.firstName", ""] },
                                    " ",
                                    { $ifNull: ["$user.lastName", ""] },
                                ],
                            },
                            regex: regexPattern,
                            options: "i",
                        },
                    },
                }
            );
        }

        if (searchConditions.length) {
            pipeline.push({ $match: { $or: searchConditions } });
        }

        // Add fullName field for sorting
        pipeline.push({
            $addFields: {
                userFullName: {
                    $concat: [
                        { $ifNull: ["$user.firstName", ""] },
                        " ",
                        { $ifNull: ["$user.lastName", ""] },
                    ],
                },
            },
        });

        // Dynamic sorting
        const sortField =
            typeof sortKey === "string" && sortKey === "userFullName"
                ? "userFullName"
                : typeof sortKey === "string"
                    ? sortKey
                    : "createdAt";
        const sortObj: Record<string, 1 | -1> = {};
        sortObj[sortField] = sortDirection;



        return await PaymentModel.paginate(pipeline, {
            page: page,
            perPage: limit,
            sort: sortObj
        })



    }

    async getById(options: { paymentId: MongoObjectId }) {

        // const { id } = req.params;
        const { paymentId } = options ?? {};
        // if (!isValidObjectId(id)) {
        //     res.status(400).json({ error: "Invalid Payment ID" });
        //     return;
        // }

        const payment = await PaymentModel
            .findById(paymentId)
            .lean();
        if (!payment) {
            throw new NotFoundError("Payment not found")
        }
        return payment
        // res.json({ status: "success", data: payment });

    }

    async delete(options: { paymentId: MongoObjectId }) {
        const { paymentId } = options ?? {}
        // const { id } = req.params;


        const deleted = await PaymentModel.findByIdAndDelete(paymentId).lean();
        if (!deleted) {
            throw new NotFoundError("Payment not found")
        }

        // res.json({ message: "Payment deleted successfully" });

    }
}

export const paymentManagementService = new PaymentManagementService();
