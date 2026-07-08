import { BadRequestError } from "@/helper/error-handler/ApiError";
import { Request, Response } from "express";
import { paymentManagementService } from "../services/payment.management.service";
import { validateObjectId } from "@/utils/mongo.helper";

class PaymentController {
    async create(req: Request, res: Response) {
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
        } = req.body;

        if (
            !userId ||
            !stripePaymentIntentId ||
            !amount ||
            !currency ||
            !status
        ) {
            throw new BadRequestError("Missing required fields")

        }
        const result = await paymentManagementService.create({
            payload: {
                userId,
                subscriptionId,
                stripePaymentIntentId,
                stripeSubscriptionId,
                amount,
                currency,
                status,
                paymentMethod,
                paymentPurpose,
            }
        })
        return res.sendApiResponse({
            data: result,
            statusCode: 201
        })

    }

    async getAll(req: Request, res: Response) {

        const {
            page = 1,
            limit = 10,
            searchTerm = "",
            status = "",
            userId = "",
            paymentPurpose = "",
            sortOrder,
            sortKey
        } = req.query;


        const result = await paymentManagementService.getAll({
            queryFilter: {
                page,
                limit,
                searchTerm,
                status,
                userId,
                paymentPurpose,
                sortOrder,
                sortKey
            }
        })
        return res.sendApiResponse({
            message: "Payments fetched successfully.",
            raw: true,
            data: result
        })


    }

    async getById(req: Request, res: Response) {
        const paymentId = validateObjectId(req.params.id, true, "Invalid payment ID")
        const payment = await paymentManagementService.getById({
            paymentId
        })

        return res.sendApiResponse({
            data: payment
        })

    }

    async delete(req: Request, res: Response) {
        const paymentId = validateObjectId(req.params.id, true, "Invalid payment ID")
        await paymentManagementService.delete({
            paymentId
        })

        return res.sendApiResponse({
            message: "Payment record deleted successfully"
        })
    }
}

export const paymentController = new PaymentController();
