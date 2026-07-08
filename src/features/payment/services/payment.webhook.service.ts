import { isValidObjectId } from "mongoose";
import { paymentService } from "./payment.service";
import { PlanDetailsModel } from "@/features/plan/models/plans.model";
import { BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { User } from "@/features/user/models/user/user.model";
import { PaymentModel } from "../models/payment.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { UserSubscriptionModel } from "@/features/subscription/models/userSubscription.model";


class PaymentWebhookService {


    async createCustomer(options: { payload: any }) {
        const { payload } = options ?? {}
        // const { userId, email, billingAddress, shippingAddress } = req.body;
        const { userId, email, billingAddress, shippingAddress } = payload ?? {}

        if (!isValidObjectId(userId)) {
            throw new BadRequestError("Invalid userId")
        }

        if (!email || typeof email !== "string") {
            throw new BadRequestError("Valid email is required")

        }

        // Validate addresses
        if (!billingAddress || !shippingAddress) {
            throw new BadRequestError("Billing and shipping addresses are required",)

        }

        const requiredAddressFields = [
            "line1",
            "city",
            "state",
            "postal_code",
            "country",
        ];
        for (const field of requiredAddressFields) {
            if (!billingAddress[field] || !shippingAddress[field]) {
                throw new BadRequestError(`Missing required address field: ${field}`,)
            }
        }

        const customerId = await paymentService.createCustomer({
            email,
            userId,
            billingAddress,
            shippingAddress,
        });

        return {
            customerId
        }
        // res.status(201).json({
        //     message: "Customer created",
        //     customerId,
        // });

    }

    async createSubscription(options: { payload: any }) {
        // const { userId, subscriptionId, paymentMethodId } = req.body;
        // let { customerId, priceId } = req.body;
        const { payload } = options ?? {}
        const { userId, subscriptionId, paymentMethodId } = payload ?? {}
        let { customerId, priceId } = payload ?? {}
        if (!isValidObjectId(userId) || !isValidObjectId(subscriptionId)) {
            throw new BadRequestError("Invalid userId or subscriptionId")
        }

        // Fetch priceId from PlanDetails if not provided
        if (!priceId) {
            const plan = await PlanDetailsModel.findById(subscriptionId);
            if (!plan) {
                throw new NotFoundError("Plan not found")
            }
            if (!plan.stripePriceId) {
                throw new BadRequestError("Plan has no associated Stripe Price",)
            }
            priceId = plan.stripePriceId;
        }

        // Fetch customerId from User if not provided
        if (!customerId) {
            const user = await User.findById(userId);
            if (!user) {
                throw new NotFoundError("User not found")
            }
            if (!user.stripeCustomerId) {
                throw new BadRequestError("User has no associated Stripe customer",)
            }
            customerId = user.stripeCustomerId;
        }

        const subscription = await paymentService.createSubscription(
            userId,
            subscriptionId,
            customerId,
            paymentMethodId,
            priceId
        );

        return {
            subscription
        }
        // res.status(201).json({
        //     message: "Subscription created",
        //     subscription,
        // });

    }

    async attachPaymentMethod(options: { payload: any }) {
        // const { customerId, paymentMethodId } = req.body;
        const { payload } = options ?? {}
        const { customerId, paymentMethodId } = payload ?? {}


        if (!customerId || !paymentMethodId) {
            throw new BadRequestError("customerId and paymentMethodId are required")
        }

        await paymentService.attachPaymentMethod(
            customerId,
            paymentMethodId
        );

        // res.status(200).json({
        //     message: "Payment method attached successfully",
        // });

    }

    async createPayment(options: { payload: any }) {
        const { payload } = options ?? {}
        // const { userId, subscriptionId, amount, currency, paymentMethodId } =
        //     req.body;
        const { userId, subscriptionId, amount, currency, paymentMethodId } = payload ?? {}

        // let { customerId } = req.body;
        let { customerId } = payload ?? {}


        if (!isValidObjectId(userId) || !isValidObjectId(subscriptionId)) {
            throw new BadRequestError("Invalid userId or subscriptionId")

        }

        if (!customerId) {
            const user = await User.findById(userId);
            if (!user) {
                throw new NotFoundError("User not found")

            }
            if (!user.stripeCustomerId) {
                throw new BadRequestError("User has no associated Stripe customer")

            }
            customerId = user.stripeCustomerId;
        }

        const paymentData = {
            userId,
            subscriptionId,
            amount,
            currency,
            paymentMethodId,
            customerId,
        };

        const payment = await paymentService.processPayment(paymentData);

        return payment

    }

    async getAllPayments() {
        const payments = await PaymentModel
            .find()
            .sort({ createdAt: -1 })
            .lean();
        return { payments }
        // res.json({ payments });

    }

    async getPaymentById(options: { paymentId: MongoObjectId }) {
        const { paymentId } = options ?? {}
        // const { id } = req.params;


        const payment = await PaymentModel.findById(paymentId).lean();
        if (!payment) {
            throw new NotFoundError("Payment not found")
        }

        return { payment }
        // res.json({ payment });

    }

    async cancelSubscription(options: { payload: any }) {
        const { payload } = options ?? {}
        // const { userId, subscriptionId } = req.body;
        const { userId, subscriptionId } = payload ?? {}


        if (!isValidObjectId(userId) || !isValidObjectId(subscriptionId)) {
            throw new BadRequestError("Invalid userId or subscriptionId")
        }

        const subscription = await paymentService.cancelSubscription(
            userId,
            subscriptionId
        );
        return subscription
        // res.json({
        //     message: "Subscription cancelled",
        //     subscription,
        // });

    }

    async getAllSubscriptions() {
        const subscriptions = await UserSubscriptionModel.find().sort({
            createdAt: -1,
        }).lean();
        return subscriptions
        // res.json({ subscriptions });

    }

    async getSubscriptionById(options: { subscriptionId: MongoObjectId }) {
        const { subscriptionId } = options ?? {}
        // const { id } = req.params;

        const subscription = await UserSubscriptionModel.findById(subscriptionId);
        if (!subscription) {
            throw new NotFoundError("Subscription not found")

        }
        return {
            subscription
        }

    }

    async handleWebhook(options: { signature: string, payload: any }) {

        const { signature, payload = {} } = options ?? {}
        // const signature = req.headers["stripe-signature"] as string;
        if (!signature) {
            throw new BadRequestError("Missing Stripe signature")

        }

        // await paymentService.handleWebhook(req.body, signature);
        await paymentService.handleWebhook(payload, signature);

        // res.json({ message: "Webhook processed successfully" });

    }
}

export const paymentWebhookService = new PaymentWebhookService();
