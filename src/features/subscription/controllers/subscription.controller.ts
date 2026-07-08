import { Request, Response } from "express";
import { subscriptionService } from "../services/subscription.service";
import { validateObjectId } from "@/utils/mongo.helper";
import { StripeInstance } from "@/config/stripConfig";
import { ENV } from "@/config/env.config";


class SubscriptionController {
    // Create Stripe checkout session
    async createCheckoutSession(req: Request, res: Response) {

        const planId = validateObjectId(req.body.planId);

        const userId = req.user?._id;

        const result = await subscriptionService.createCheckoutSession({
            planId,
            userId
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })
        // res
        //     .status(200)
        //     .json({ success: true, sessionId: session.id, url: session.url });

    }

    // Stripe webhook handler
    async handleStripeWebhook(req: Request, res: Response) {
        const signature = req.headers["stripe-signature"] as string;

        const webhookSecret = ENV.STRIPE_WEBHOOK_SECRET!;

        const stripeEvent = StripeInstance.webhooks.constructEvent(
            req.body,
            signature,
            webhookSecret
        );

        await subscriptionService.handleStripeWebhook({
            stripeEvent,
        })


        return res.sendApiResponse({
            message: "Success",

        })
        // res.status(200).json({ received: true });

    }

    async createFreePlanStripeSession(req: Request, res: Response) {
        const { planId } = req.body;
        const userId = req.user?._id;

        const result = await subscriptionService.createFreePlanStripeSession({
            planId,
            userId
        })
        res.json(result)

    }
}

export const subscriptionController = new SubscriptionController();
