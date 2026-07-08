// controllers/subscription.controller.ts
import Stripe from "stripe";

import { MongoObjectId } from "@/types/mongo/mongo.type";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/helper/error-handler/ApiError";
import { User } from "@/features/user/models/user/user.model";
import { PlanDetailsModel } from "@/features/plan/models/plans.model";
import { StripeInstance } from "@/config/stripConfig";
import { ENV } from "@/config/env.config";
import { InvoiceModel } from "@/features/invoice/models/invoice.model";
import { DepositModel } from "@/features/deposit/models/deposit.model";
import { PaymentModel } from "@/features/payment/models/payment.model";
import mongoose from "mongoose";
import { UserSubscriptionModel } from "@/features/subscription/models/userSubscription.model";


class SubscriptionService {
    // Create Stripe checkout session
    async createCheckoutSession(options: { planId: MongoObjectId, userId: MongoObjectId }) {

        // const { planId } = req.body;

        // const userId = req.user?.id;

        const { planId, userId } = options ?? {}


        // const userId = req.user?.id;
        const user = await User.findById(userId);

        if (user?.role !== "seller") {
            throw new ForbiddenError("Please become a seller to purchase a plan.")
        }

        if (!planId) {
            throw new BadRequestError("planId not found in request")
        }

        const plan = await PlanDetailsModel.findById(planId);

        if (!plan) {
            throw new BadRequestError("Invalid plan.")
        }

        if (plan.isFree) {
            const existingActiveFreePlan = await UserSubscriptionModel.findOne({
                userId,
                status: "active",
            }).populate("planId");

            if (
                existingActiveFreePlan &&
                existingActiveFreePlan.planId &&
                (existingActiveFreePlan.planId as any).isFree &&
                existingActiveFreePlan.endDate > new Date()
            ) {
                throw new BadRequestError("You already have an active free plan.")
            }

            // User does NOT have active free plan → create new subscription
            // If the plan is free, create a UserSubscription directly without Stripe

            await UserSubscriptionModel.updateMany(
                { userId, status: "active" },
                { $set: { status: "expired", endDate: new Date() } }
            );

            const startDate = new Date();
            const endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + plan.durationInDays);

            await UserSubscriptionModel.create({
                userId: new mongoose.Types.ObjectId(userId),
                planId: plan._id,
                status: "active",
                startDate,
                endDate,
            });

            // res.status(200).json({ message: "free plan activated" });
            return;
        }

        if (!plan.stripePriceId) {
            throw new NotFoundError("Invalid plan or Stripe Price ID not found")
        }

        const session = await StripeInstance.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "subscription",
            currency: "inr",
            line_items: [
                {
                    price: plan.stripePriceId,
                    quantity: 1,
                },
            ],
            customer_email: user?.email ?? "",
            client_reference_id: userId.toString(), // ⭐ Stripe best practice
            shipping_address_collection: {
                allowed_countries: ["US", "CA", "GB", "AU", "IN"], // Adjust as needed
            },
            success_url: `${ENV.CLIENT_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${ENV.CLIENT_URL}/cancel`,
            metadata: {
                server_url: ENV.SERVER_URL!,
                userId: userId.toString(),
                planId: (plan as { _id: string })._id.toString(),
            },
            subscription_data: {
                metadata: {
                    userId: userId.toString(),
                    planId: (plan as { _id: string })._id.toString(),
                    server_url: ENV.SERVER_URL!,
                },
            },
        });
        return {
            sessionId: session.id, url: session.url
        }
        // res
        //     .status(200)
        //     .json({ success: true, sessionId: session.id, url: session.url });

    }

    // Stripe webhook handler
    async handleStripeWebhook(options: { stripeEvent: Stripe.Event }) {
        const { stripeEvent } = options ?? {}
        const event = stripeEvent

        switch (event.type) {
            case "checkout.session.completed": {
                const sessionObj = event.data.object as Stripe.Checkout.Session;

                // Fetch complete session to ensure metadata exists
                const session = await StripeInstance.checkout.sessions.retrieve(
                    sessionObj.id
                );


                const { userId, purpose } = session.metadata || {};

                if (purpose === "wining_bid_payment") {
                    try {
                        const invoice = await InvoiceModel.findOne({
                            buyer: userId,
                            paymentStatus: "pending",
                            totalAmount: (session.amount_total ?? 0) / 100,
                        });

                        if (!invoice) {
                            console.warn(
                                `⚠️ No pending invoice found for winning bid payment from user ${userId}`
                            );
                            break;
                        }

                        invoice.paymentStatus = "paid";
                        await invoice.save();


                        console.log(
                            `✅ Winning bid payment recorded and invoice marked as paid for user ${userId}`
                        );
                    } catch (err) {
                        console.error(`❌ Error processing winning bid payment:`, err);
                    }
                } else {
                    console.log(
                        `ℹ️ checkout ${session.id} not a deposit or winning bid, skipping`
                    );
                }

                break;
            }

            case "payment_intent.succeeded": {
                const intent = event.data.object as Stripe.PaymentIntent;
                const { userId, purpose, method } = intent.metadata || {};

                if (!userId) {
                    console.error("❌ PaymentIntent succeeded without metadata.userId");
                    break;
                }

                // 🔹 Handle Auction Deposit Payments
                if (purpose === "auction_security_deposit" || method === "paypay") {
                    try {
                        const paymentMethod = intent.payment_method_types.includes(
                            "paypay"
                        )
                            ? "paypay"
                            : "card";

                        // 1. Create Deposit record
                        await DepositModel.create({
                            userId,
                            amount: intent.amount_received / 100, // Convert cents to dollars
                            currency: intent.currency,
                            method: paymentMethod,
                            status: "confirmed",
                            paymentIntentId: intent.id,
                            description: intent.description || "Auction security deposit",
                            shipping: intent.shipping || undefined,
                            billing: intent.metadata,
                        });

                        // 2. Create Payment record
                        await PaymentModel.create({
                            userId: new mongoose.Types.ObjectId(userId),
                            stripePaymentIntentId: intent.id,
                            amount: (intent.amount_received ?? 0) / 100,
                            currency: intent.currency,
                            status: "succeeded",
                            paymentPurpose: "auction_security_deposit",
                            paymentMethod: paymentMethod,
                        });

                        // 3. Update user to allow bidding
                        const user = await User.findById(userId);
                        if (user) {
                            user.isAllowBid = true;
                            await user.save();
                            console.log(
                                `✅ ${paymentMethod} deposit and payment recorded for user ${userId}`
                            );
                        } else {
                            console.error(`❌ User not found for userId: ${userId}`);
                        }
                    } catch (err) {
                        console.error(
                            `❌ Error processing ${method || "card"} deposit/payment:`,
                            err
                        );
                    }
                }

                break;
            }

            case "invoice.payment_succeeded": {
                const invoice = event.data.object;

                // Old way (doesn't work for you):
                // const subscriptionId = invoice.subscription;
                const subscriptionDetails = invoice?.parent?.subscription_details;

                let subscriptionId;

                if (invoice.parent?.type === "subscription_details") {
                    subscriptionId = subscriptionDetails?.subscription;
                }

                //  fallback to old field if it exists:
                subscriptionId = (invoice as any).subscription || subscriptionId;

                if (!subscriptionId) {
                    console.error("❌ Invoice does not have a subscription ID");
                    return {
                        message: "Invoice does not have a subscription ID"

                    }
                    // return sendApiResponseHelper(res, {
                    //     message: "Invoice does not have a subscription ID"
                    // })
                }

                const subscription = await StripeInstance.subscriptions.retrieve(
                    subscriptionId
                );

                // console.log({ subscriptionId, subscriptionDetails, subscription })

                const { userId, planId } = subscription.metadata;

                if (!userId || !planId) {
                    console.error("❌ Metadata missing userId or planId");
                    return {
                        message: "Metadata missing userId or planId",

                    }
                    // return sendApiResponseHelper(res, {
                    //     message: "Metadata missing userId or planId",
                    // })

                }
                // here is handle subscription paid creation
                try {
                    // Create Payment
                    const payment = await PaymentModel.create({
                        userId: new mongoose.Types.ObjectId(userId),
                        // stripePaymentIntentId: (invoice as any).payment_intent as string,
                        stripePaymentIntentId: invoice.id,
                        invoiceId: invoice.id,
                        stripeSubscriptionId: subscription.id,
                        amount: (invoice.amount_paid ?? 0) / 100,
                        currency: invoice.currency,
                        status: "succeeded",
                        paymentPurpose: "subscription",
                        paymentMethod:
                            invoice.payment_settings?.payment_method_types?.includes("card")
                                ? "card"
                                : "unknown",
                    });

                    await UserSubscriptionModel.updateMany(
                        {
                            userId: new mongoose.Types.ObjectId(userId),
                            status: "active",
                        },
                        {
                            status: "expired",
                            expiredAt: new Date(),
                        }
                    );

                    // Create UserSubscription
                    const plan = await PlanDetailsModel.findById(planId);
                    const startDate = new Date();
                    const endDate = new Date(startDate);

                    if (plan) {
                        endDate.setDate(startDate.getDate() + plan.durationInDays);
                    } else {
                        console.error(`❌ Plan not found for planId: ${planId}`);
                    }

                    await UserSubscriptionModel.create({
                        userId: new mongoose.Types.ObjectId(userId),
                        planId: new mongoose.Types.ObjectId(planId),
                        paymentId: payment._id,
                        status: "active",
                        startDate,
                        endDate,
                    });
                } catch (err) {
                    console.error("❌ Error creating subscription record:", err);
                }

                break;
            }

            case "charge.refunded": {
                const charge = event.data.object as Stripe.Charge;
                const paymentIntentId = charge.payment_intent as string;

                // Check if this is a deposit or subscription payment
                const deposit = await DepositModel.findOne({ paymentIntentId });
                if (deposit) {
                    // Handle deposit refund
                    await DepositModel.findOneAndUpdate(
                        { paymentIntentId },
                        { status: "refunded" }
                    );
                    console.log(
                        `✅ Deposit refunded for PaymentIntent ${paymentIntentId}`
                    );
                } else {
                    // Handle subscription refund
                    const payment = await PaymentModel.findOneAndUpdate(
                        { stripePaymentIntentId: paymentIntentId },
                        { status: "refunded" }
                    );

                    if (payment) {
                        await UserSubscriptionModel.findOneAndUpdate(
                            { paymentId: payment._id },
                            { status: "cancelled" }
                        );
                        console.log(
                            `✅ Subscription marked cancelled due to refund for PaymentIntent ${paymentIntentId}`
                        );
                    }
                }

                break;
            }

            case "customer.subscription.deleted": {
                const subscription = event.data.object as Stripe.Subscription;
                const { userId } = subscription.metadata;

                if (!userId) {
                    console.error("❌ Subscription deleted without metadata.userId");
                    break;
                }

                await UserSubscriptionModel.findOneAndUpdate(
                    { stripeSubscriptionId: subscription.id },
                    { status: "cancelled" }
                );

                console.log(
                    `✅ Subscription cancelled: ${subscription.id} for user ${userId}`
                );
                break;
            }

            default:
                console.log(`ℹ️ Unhandled event type: ${event.type}`);
        }
        return { received: true }
        // res.status(200).json({ received: true });

    }

    // Optional: Get user subscription history
    async getUserSubscriptions(options: { userId: MongoObjectId }) {
        const { userId } = options ?? {}
        // const userId = req.user?.id;
        const subscriptions = await UserSubscriptionModel
            .find({ userId })
            .populate("planId")
            .lean();
        return subscriptions
        // res.status(200).json({ success: true, subscriptions });

    }
    // Optional: Get user subscription history
    async cancelSubscription(options: { stripeSubscriptionId: any }) {
        // const { stripeSubscriptionId } = req.body;
        const { stripeSubscriptionId } = options ?? {}
        if (!stripeSubscriptionId) {
            throw new NotFoundError("Missing subscription ID")

        }

        // 1. Retrieve the subscription
        const subscription = await StripeInstance.subscriptions.retrieve(
            stripeSubscriptionId
        );

        if (!subscription.latest_invoice) {
            // Cancel the subscription if no invoice exists (e.g., trial period)
            const cancelledSub = await StripeInstance.subscriptions.cancel(
                stripeSubscriptionId
            );

            await UserSubscriptionModel.findOneAndUpdate(
                { stripeSubscriptionId },
                { status: "cancelled" }
            );
            return {
                message: "Subscription cancelled (no invoice to refund)",
                data: { cancelledSub },
            }
            // res.status(200).json({
            //     message: "Subscription cancelled (no invoice to refund)",
            //     data: { cancelledSub },
            // });
            // return;
        }

        const latestInvoiceId = subscription.latest_invoice as string;

        // 2. Get the latest invoice
        const invoice = (await StripeInstance.invoices.retrieve(
            latestInvoiceId
        )) as Stripe.Invoice;

        console.log("Latest Invoice:", invoice);

        // 3. Check if the invoice has a payment_intent and was paid
        if ((invoice as any).payment_intent && invoice.status === "paid") {
            const paymentIntentId = (invoice as any).payment_intent as string;

            // 4. Refund the payment
            const refund = await StripeInstance.refunds.create({
                payment_intent: paymentIntentId,
            });

            // 5. Update Payment record
            await PaymentModel.findOneAndUpdate(
                { stripePaymentIntentId: paymentIntentId },
                { status: "refunded" }
            );

            // 6. Cancel the subscription
            const cancelledSub = await StripeInstance.subscriptions.cancel(
                stripeSubscriptionId
            );

            // 7. Update UserSubscription record
            await UserSubscriptionModel.findOneAndUpdate(
                { stripeSubscriptionId },
                { status: "cancelled" }
            );
            return {
                message: "Subscription cancelled and payment refunded",
                data: { refund, cancelledSub },
            }
            // res.status(200).json({
            //     message: "Subscription cancelled and payment refunded",
            //     data: { refund, cancelledSub },
            // });
        } else {
            // No payment intent or invoice not paid, just cancel the subscription
            const cancelledSub = await StripeInstance.subscriptions.cancel(
                stripeSubscriptionId
            );

            await UserSubscriptionModel.findOneAndUpdate(
                { stripeSubscriptionId },
                { status: "cancelled" }
            );
            return {
                message: "Subscription cancelled (no payment to refund)",
                data: { cancelledSub },
            }
            // res.status(200).json({
            //     message: "Subscription cancelled (no payment to refund)",
            //     data: { cancelledSub },
            // });
        }

    }

    async createFreePlanStripeSession(options: { planId: MongoObjectId, userId: MongoObjectId }) {
        // const { planId } = req.body;
        // const userId = req.user?.id;

        const { planId, userId } = options ?? {};

        const user = await User.findById(userId);
        const plan = await PlanDetailsModel.findById(planId);

        if (!plan || !plan.isFree) {
            throw new BadRequestError("Not a free plan")

        }

        const session = await StripeInstance.checkout.sessions.create({
            mode: "setup", // correct for saving a card without payment

            payment_method_types: ["card"],

            customer_email: user?.email || "",

            success_url: `${ENV.CLIENT_URL}/free-plan-success?planId=${planId}`,
            cancel_url: `${ENV.CLIENT_URL}/cancel`,

            metadata: {
                userId: String(userId),
                planId: String(planId),
                isFree: "true",
            },
        });
        return {
            success: true,
            url: session.url
        }

    }
}

export const subscriptionService = new SubscriptionService();
