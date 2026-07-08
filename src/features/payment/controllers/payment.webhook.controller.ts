import { Request, Response } from "express";
import { paymentWebhookService } from "../services/payment.webhook.service";
import { validateObjectId } from "@/utils/mongo.helper";


class PaymentWebhookController {


    async createCustomer(req: Request, res: Response) {
        const { userId, email, billingAddress, shippingAddress } = req.body;

        const result = await paymentWebhookService.createCustomer({
            payload: { userId, email, billingAddress, shippingAddress }
        })

        res.status(201).json({
            message: "Customer created",
            customerId: result?.customerId,
        });

    }

    async createSubscription(req: Request, res: Response) {
        const { userId, subscriptionId, paymentMethodId, customerId, priceId } = req.body;

        const result = await paymentWebhookService.createSubscription({
            payload: {
                userId,
                subscriptionId,
                paymentMethodId,
                customerId,
                priceId
            }
        })



        res.status(201).json({
            message: "Subscription created",
            subscription: result?.subscription,
        });

    }

    async attachPaymentMethod(req: Request, res: Response) {
        const { customerId, paymentMethodId } = req.body;
        await paymentWebhookService.attachPaymentMethod({
            payload: { customerId, paymentMethodId }
        })
        res.status(200).json({
            message: "Payment method attached successfully",
        });

    }

    async createPayment(req: Request, res: Response) {
        const { customerId, userId, subscriptionId, amount, currency, paymentMethodId } = req.body;

        const payment = await paymentWebhookService.createPayment({
            payload: { customerId, userId, subscriptionId, amount, currency, paymentMethodId }
        })


        res.status(201).json({
            message: "Payment created",
            payment,
        });

    }

    async getAllPayments(_req: Request, res: Response) {
        const result = await paymentWebhookService.getAllPayments()

        res.json(result);

    }

    async getPaymentById(req: Request, res: Response) {
        const paymentId = validateObjectId(req.params.id, true, "Invalid payment ID");
        const result = await paymentWebhookService.getPaymentById({ paymentId })
        res.json(result);

    }

    async cancelSubscription(req: Request, res: Response) {
        const { userId, subscriptionId } = req.body;

        const subscription = await paymentWebhookService.cancelSubscription({ payload: { userId, subscriptionId } })

        res.json({
            message: "Subscription cancelled",
            subscription,
        });

    }

    async getAllSubscriptions(_req: Request, res: Response) {
        const subscriptions = await paymentWebhookService.getAllSubscriptions()

        res.json({ subscriptions });

    }

    async getSubscriptionById(req: Request, res: Response) {
        const subscriptionId = validateObjectId(req.params.id, true, "Invalid subscription ID");
        const subscription = await paymentWebhookService.getSubscriptionById({
            subscriptionId
        })
        res.json({ subscription })


    }

    async handleWebhook(req: Request, res: Response) {
        const signature = req.headers["stripe-signature"] as string;


        await paymentWebhookService.handleWebhook({
            payload: req.body,
            signature
        })

        res.json({ message: "Webhook processed successfully" });

    }
}

export const paymentWebhookController = new PaymentWebhookController();
