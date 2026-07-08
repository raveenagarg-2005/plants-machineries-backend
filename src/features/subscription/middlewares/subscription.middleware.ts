import { Request, Response, NextFunction } from "express";
import { UserSubscriptionModel } from "../models/userSubscription.model";
import { Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/helper/error-handler/ApiError";


export const authorizeSubscription = (options?: { checkListings?: boolean }) =>
    async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.user?.id;

        if (!userId) {
            throw new UnauthorizedError("Unauthorized")
        }

        const now = new Date();

        // Get the active subscription with plan details
        const activeSub = await UserSubscriptionModel.findOne({
            userId,
            status: "active",
            startDate: { $lte: now },
            endDate: { $gte: now },
        }).populate("planId"); // populate to access plan info

        if (!activeSub) {
            throw new NotFoundError("No active subscription found.")

        }

        const plan = activeSub.planId as any; // populated plan

        // Optional: enforce listing limits
        if (options?.checkListings && plan?.maxListings !== undefined) {
            const activeListings = await Machinery.countDocuments({
                seller: userId,
            });
            if (activeListings >= plan?.maxListings) {
                throw new ForbiddenError(`Listing limit reached (${plan.maxListings}). Upgrade your plan to add more.`)
            }
        }

        req.subscription = activeSub;
        next();

    };
