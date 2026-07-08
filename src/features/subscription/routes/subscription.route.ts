import express from "express";

// routes/subscription.routes.ts
import { Router } from "express";
import { subscriptionController } from "../controllers/subscription.controller";


const router = Router();

router.post(
    "/create-checkout-session",
    subscriptionController.createCheckoutSession
);
router.post(
    "/webhook",
    express.raw({ type: "application/json" }),
    subscriptionController.handleStripeWebhook
);



router.post("/free-plan-stripe-session", subscriptionController.createFreePlanStripeSession)

export default router;


// /payments/webhook
// /subscriptions/webhook
