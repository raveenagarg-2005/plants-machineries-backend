import { Request, Response } from "express";
import { planManagementService } from "../services/plan.mangement.service";
import { validateObjectId } from "@/utils/mongo.helper";

class PlanManagementController {

    async create(req: Request, res: Response) {
        const adminUserId = req.user?._id
        const {
            planName,
            price,
            durationInDays,
            features,
            currency = "usd",
            isFree = false,
            maxListings,
        } = req.body;

        await planManagementService.create({
            adminUserId,
            payload: {
                planName,
                price,
                durationInDays,
                features,
                currency,
                isFree,
                maxListings
            }

        })
        return res.sendApiResponse({
            message: "Plan details created successfully",
            statusCode: 201
        })


    }

    async update(req: Request, res: Response) {
        const planId = validateObjectId(req.params.planId, true, "Invalid plan ID");
        const {
            planName,
            price,
            durationInDays,
            features,
            currency,
            isFree,
            maxListings
        } =
            req.body;
        await planManagementService.update({
            planId,
            payload: {
                planName,
                price,
                durationInDays,
                features,
                currency,
                isFree,
                maxListings
            }
        })

        return res.sendApiResponse({
            message: "Plan updated successfully"
        })


    }

    async delete(req: Request, res: Response) {
        const planId = validateObjectId(req.params.planId, true, "Invalid plan ID");

        await planManagementService.delete({
            planId
        })

        return res.sendApiResponse({
            message: "Plan deleted successfully"
        })


    }

    async toggleActive(req: Request, res: Response) {
        const planId = validateObjectId(req.params.planId, true, "Invalid plan ID");


        await planManagementService.toggleActive({
            planId
        })

        return res.sendApiResponse({
            message: "Plan details updated successfully"
        })


    }

}

export const planManagementController = new PlanManagementController();
