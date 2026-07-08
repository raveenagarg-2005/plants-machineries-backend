import Stripe from "stripe";
import { isValidObjectId } from "mongoose";
import { StripeInstance } from "@/config/stripConfig";
import { BadRequestError } from "@/helper/error-handler/ApiError";


class DepositService {
    async createBidderStripeDeposit(options: { payload: any }) {
        const { payload } = options ?? {}
        //code here
        // const { amount, userId, shipping, currency, billing } = req.body;
        const { amount, userId, shipping, currency, billing } = payload ?? {};


        // Validate input
        if (!amount || !userId || !currency) {
            throw new BadRequestError("Missing amount, userId, or currency")

        }

        if (!isValidObjectId(userId)) {
            throw new BadRequestError("Invalid userId ID")
        }

        if (!billing || !billing.address) {
            throw new BadRequestError("Valid billing address required")
        }

        const depositAmount = amount * 100; // Convert to cents

        const paymentIntent = await StripeInstance.paymentIntents.create({
            amount: depositAmount,
            currency: currency.toLowerCase() || "usd",
            payment_method_types: ["card"],
            shipping: {
                name: shipping.name || "Auction User",
                address: {
                    line1: shipping.address.line1 || "123 Auction St",
                    city: shipping.address.city || "Auction City",
                    state: shipping.address.state || "CA",
                    postal_code: shipping.address.postal_code || "90210",
                    country: "IN",
                },
            },
            description: "Auction security deposit for user participation",
            metadata: {
                userId,
                purpose: "auction_security_deposit",
                method: "card",
                type: "deposit",
                billing_name: billing.name || "Auction User",
                billing_address_line1: billing.address.line1 || "123 Auction St",
                billing_address_city: billing.address.city || "Auction City",
                billing_address_state: billing.address.state || "CA",
                billing_address_postal_code: billing.address.postal_code || "90210",
                billing_address_country: billing.address.country || "IN",
            },
        });
        return {
            clientSecret: paymentIntent.client_secret
        }
        // res.json({ clientSecret: paymentIntent.client_secret });

    }

    async createPayPayPaymentIntent(options: { payload: any }) {
        const { payload } = options ?? {}
        const { amount, userId, currency, shipping, billing } = payload ?? {}

        // const { amount, userId, currency, shipping, billing } = req.body;


        // Validate input
        if (!amount || !userId || !currency) {
            throw new BadRequestError("Missing amount, userId, or currency")

        }

        if (!isValidObjectId(userId)) {
            throw new BadRequestError("Invalid userId ID")
        }

        const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
            amount: Math.round(amount * 100),
            currency: currency.toLowerCase() || "usd",
            payment_method_types: ["paypay"],
            description: "PayPay deposit for auction participation",
            metadata: {
                userId,
                method: "paypay",
                type: "deposit",
                purpose: "auction_security_deposit",
            },
        };

        // Add shipping and billing metadata if provided (for India compliance)
        if (shipping && shipping.address) {
            paymentIntentParams.shipping = {
                name: shipping.name || "Auction User",
                address: {
                    line1: shipping.address.line1 || "123 Auction St",
                    city: shipping.address.city || "Auction City",
                    state: shipping.address.state || "CA",
                    postal_code: shipping.address.postal_code || "90210",
                    country: "IN",
                },
            };
            paymentIntentParams.metadata = {
                ...paymentIntentParams.metadata,
                billing_name: billing?.name || "Auction User",
                billing_address_line1: billing?.address?.line1 || "123 Auction St",
                billing_address_city: billing?.address?.city || "Auction City",
                billing_address_state: billing?.address?.state || "CA",
                billing_address_postal_code: billing?.address?.postal_code || "90210",
                billing_address_country: billing?.address?.country || "IN",
            };
        }

        const paymentIntent = await StripeInstance.paymentIntents.create(
            paymentIntentParams
        );
        return {
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        }
        // res.status(200).json({
        //     clientSecret: paymentIntent.client_secret,
        //     paymentIntentId: paymentIntent.id,
        // });

    }

    async getPaymentIntentStatus(options: { clientSecret: string }) {
        const { clientSecret } = options ?? {}
        // const clinetSecret = req.params.clientSecret as any
        const intent = await StripeInstance.paymentIntents.retrieve(
            clientSecret
        );
        return { status: intent.status }
        // res.json({ status: intent.status });

    }


}

export const depositService = new DepositService();
