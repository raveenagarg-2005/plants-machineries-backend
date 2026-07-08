import Stripe from "stripe";
import Queue, { Queue as QueueType } from "bull";
import { stripConfig, StripeInstance } from "@/config/stripConfig";
import { User } from "@/features/user/models/user/user.model";
import { logger } from "@/utils/logger/logger";
import { IUserSubscription, UserSubscriptionModel } from "@/features/subscription/models/userSubscription.model";
import { IPayment, PaymentModel } from "../models/payment.model";



interface Address {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
}

export class PaymentService {
    private stripe: Stripe;
    private paymentQueue: QueueType;

    constructor() {
        this.stripe = StripeInstance;
        this.paymentQueue = new Queue("payment-queue", {
            redis: stripConfig.redisConfig,
        });
        this.setupQueueProcessors();
    }

    async createCustomer(data: {
        email: string;
        userId: string;
        billingAddress?: Address;
        shippingAddress?: Address;
    }): Promise<string> {
        try {
            const { email, userId, billingAddress, shippingAddress } = data;
            const user = await User.findById(userId);
            if (!user) {
                throw new Error("User not found");
            }
            if (user.stripeCustomerId) {
                return user.stripeCustomerId;
            }

            const customer = await this.stripe.customers.create({
                email,
                metadata: { userId },
                address: billingAddress, // Billing address
                shipping: shippingAddress
                    ? {
                        address: shippingAddress,
                        name: email, // Use email as a placeholder; adjust as needed
                    }
                    : undefined,
            });

            user.stripeCustomerId = customer.id;
            await user.save();

            logger.info(`Created Stripe customer ${customer.id} for user ${userId}`);
            return customer.id;
        } catch (error) {
            logger.error("Create customer error:", error);
            if (error instanceof Error) {
                throw new Error(`Failed to create customer: ${error.message}`);
            } else {
                throw new Error("Failed to create customer: Unknown error");
            }
        }
    }

    async attachPaymentMethod(
        customerId: string,
        paymentMethodId: string
    ): Promise<void> {
        try {
            await this.stripe.paymentMethods.attach(paymentMethodId, {
                customer: customerId,
            });
            await this.stripe.customers.update(customerId, {
                invoice_settings: { default_payment_method: paymentMethodId },
            });
            logger.info(
                `Attached payment method ${paymentMethodId} to customer ${customerId}`
            );
        } catch (error) {
            logger.error("Attach payment method error:", error);
            if (error instanceof Error) {
                throw new Error(`Failed to attach payment method: ${error.message}`);
            } else {
                throw new Error("Failed to attach payment method: Unknown error");
            }
        }
    }

    async createSubscription(
        userId: string,
        subscriptionId: string,
        customerId: string,
        paymentMethodId: string,
        priceId: string
    ): Promise<IUserSubscription> {
        try {
            if (!priceId) {
                throw new Error("Price ID is required for subscription");
            }

            await this.attachPaymentMethod(customerId, paymentMethodId);

            const stripeSubscription = await this.stripe.subscriptions.create({
                customer: customerId,
                items: [{ price: priceId }],
                default_payment_method: paymentMethodId,
                expand: ["latest_invoice.payment_intent"],
            });

            const subscription = new UserSubscriptionModel({
                userId,
                subscriptionId,
                status: "active",
                startDate: new Date(),
                endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                paymentId: null,
            });

            await subscription.save();

            const payment = await this.processPayment({
                userId,
                subscriptionId,
                amount:
                    stripeSubscription.items.data[0] &&
                        stripeSubscription.items.data[0].price &&
                        stripeSubscription.items.data[0].price.unit_amount != null
                        ? stripeSubscription.items.data[0].price.unit_amount / 100
                        : 0,
                currency:
                    stripeSubscription.items.data[0] &&
                        stripeSubscription.items.data[0].price &&
                        stripeSubscription.items.data[0].price.currency
                        ? stripeSubscription.items.data[0].price.currency
                        : "usd",
                paymentMethodId,
                customerId,
            });

            subscription.paymentId =
                typeof payment._id === "string" ? payment._id : payment._id?.toString();
            await subscription.save();

            payment.stripeSubscriptionId = stripeSubscription.id;
            await (payment as any)?.save();

            logger.info(
                `Created subscription ${stripeSubscription.id} for user ${userId}`
            );
            return subscription;
        } catch (error) {
            logger.error("Subscription creation error:", error);
            if (error instanceof Error) {
                throw new Error(`Subscription creation failed: ${error.message}`);
            } else {
                throw new Error("Subscription creation failed: Unknown error");
            }
        }
    }

    async processPayment(paymentData: {
        userId: string;
        subscriptionId: string;
        amount: number;
        currency: string;
        paymentMethodId: string;
        customerId: string;
    }
    ): Promise<IPayment> {
        try {
            const job = await this.paymentQueue.add({
                ...paymentData,
                attempts: 0,
            });
            return await this.handlePaymentJob(job.data);
        } catch (error) {
            logger.error("Payment processing error:", error);
            if (error instanceof Error) {
                throw new Error(`Payment processing failed: ${error.message}`);
            } else {
                throw new Error("Payment processing failed: Unknown error");
            }
        }
    }

    async cancelSubscription(
        userId: string,
        subscriptionId: string
    ): Promise<IUserSubscription> {
        try {
            const userSubscription = await UserSubscriptionModel.findOne({
                userId,
                subscriptionId,
                status: "active",
            });

            if (!userSubscription) {
                throw new Error("Active subscription not found");
            }

            if (userSubscription.paymentId) {
                const payment = await PaymentModel.findById(userSubscription.paymentId);
                if (payment?.stripeSubscriptionId) {
                    await this.stripe.subscriptions.cancel(payment.stripeSubscriptionId);
                }
            }

            userSubscription.status = "cancelled";
            userSubscription.endDate = new Date();
            await userSubscription.save();

            return userSubscription;
        } catch (error) {
            logger.error("Subscription cancellation error:", error);
            if (error instanceof Error) {
                throw new Error(`Subscription cancellation failed: ${error.message}`);
            } else {
                throw new Error("Subscription cancellation failed: Unknown error");
            }
        }
    }

    private async handlePaymentJob(jobData: any): Promise<IPayment> {
        const {
            userId,
            subscriptionId,
            amount,
            currency,
            paymentMethodId,
            customerId,
        } = jobData;

        try {
            const paymentIntent = await this.stripe.paymentIntents.create({
                amount: Math.round(amount * 100),
                currency,
                customer: customerId,
                payment_method: paymentMethodId,
                confirm: true,
                automatic_payment_methods: {
                    enabled: true,
                    allow_redirects: "never",
                },
            });

            const payment = new PaymentModel({
                userId,
                subscriptionId,
                stripePaymentIntentId: paymentIntent.id,
                amount,
                currency,
                status: this.mapStripeStatus(paymentIntent.status),
                paymentMethod: paymentMethodId,
            });

            await payment.save();
            await this.updateSubscriptionStatus(userId, subscriptionId, payment);

            return payment;
        } catch (error) {
            logger.error("Payment job processing error:", error);
            if (jobData.attempts < 3) {
                throw new Error("Retry payment processing");
            }
            throw error;
        }
    }

    private async updateSubscriptionStatus(
        userId: string,
        subscriptionId: string,
        payment: IPayment
    ) {
        const subscription = await UserSubscriptionModel.findOne({
            userId,
            subscriptionId,
        });

        if (!subscription) {
            throw new Error("Subscription not found");
        }

        subscription.status = payment.status === "succeeded" ? "active" : "pending";
        subscription.paymentId = payment._id?.toString();
        await subscription.save();
    }

    private mapStripeStatus(stripeStatus: string): IPayment["status"] {
        switch (stripeStatus) {
            case "succeeded":
                return "succeeded";
            case "requires_payment_method":
            case "requires_confirmation":
            case "requires_action":
                return "pending";
            case "canceled":
                return "failed";
            default:
                return "failed";
        }
    }

    private setupQueueProcessors() {
        this.paymentQueue.process(async (job) => {
            try {
                return await this.handlePaymentJob(job.data);
            } catch (error) {
                job.data.attempts = (job.data.attempts || 0) + 1;
                throw error;
            }
        });

        this.paymentQueue.on("failed", (job, err) => {
            logger.error(`Payment job ${job.id} failed:`, err);
        });

        this.paymentQueue.on("completed", (job) => {
            logger.info(`Payment job ${job.id} completed successfully`);
        });
    }

    async handleWebhook(payload: Buffer, signature: string): Promise<void> {
        try {
            const event = this.stripe.webhooks.constructEvent(
                payload,
                signature,
                stripConfig.stripeWebhookSecret
            );

            switch (event.type) {
                case "payment_intent.succeeded":
                    await this.handlePaymentSuccess(
                        event.data.object as Stripe.PaymentIntent
                    );
                    break;
                case "payment_intent.payment_failed":
                    await this.handlePaymentFailure(
                        event.data.object as Stripe.PaymentIntent
                    );
                    break;
                case "customer.subscription.deleted":
                    await this.handleSubscriptionCancelled(
                        event.data.object as Stripe.Subscription
                    );
                    break;
            }
        } catch (error) {
            logger.error("Webhook handling error:", error);
            if (error instanceof Error) {
                throw new Error(`Webhook handling failed: ${error.message}`);
            } else {
                throw new Error("Webhook handling failed: Unknown error");
            }
        }
    }

    private async handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {

        const payment = await PaymentModel.findOne({
            stripePaymentIntentId: paymentIntent.id,
        });
        if (payment) {
            payment.status = "succeeded";
            await payment.save();
            await this.updateSubscriptionStatus(
                payment.userId.toString(),
                payment.subscriptionId.toString(),
                payment
            );
        }
    }

    private async handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
        const payment = await PaymentModel.findOne({
            stripePaymentIntentId: paymentIntent.id,
        });
        if (payment) {
            payment.status = "failed";
            await payment.save();
            await this.updateSubscriptionStatus(
                payment.userId.toString(),
                payment.subscriptionId.toString(),
                payment
            );
        }
    }

    private async handleSubscriptionCancelled(subscription: Stripe.Subscription) {
        const payment = await PaymentModel.findOne({
            stripeSubscriptionId: subscription.id,
        });
        if (payment) {
            const userSubscription = await UserSubscriptionModel.findOne({
                paymentId: payment._id,
            });
            if (userSubscription) {
                userSubscription.status = "cancelled";
                userSubscription.endDate = new Date();
                await userSubscription.save();
            }
        }
    }
}


export const paymentService = new PaymentService()