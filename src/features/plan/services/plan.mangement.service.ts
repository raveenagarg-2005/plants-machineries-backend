import { StripeInstanceType, StripeInstance } from "@/config/stripConfig";
import { NotFoundError } from "@/helper/error-handler/ApiError";
import { MongoObjectId } from "@/types/mongo/mongo.type";
import { PlanDetailsModel } from "../models/plans.model";


class PlanManagementService {
    private stripe: StripeInstanceType;

    constructor(StripeInstance: StripeInstanceType) {
        if (!StripeInstance) {
            throw new Error("Stripe instance is require to run this service")
        }
        this.stripe = StripeInstance
    }

    async create(options: { payload: any, adminUserId: MongoObjectId }) {
        // const {
        //     planName,
        //     price,
        //     durationInDays,
        //     features,
        //     currency = "usd",
        //     isFree = false,
        //     maxListings, // ✅ Added
        // } = req.body;

        const { adminUserId, payload = {} } = options ?? {}
        const {
            planName,
            price,
            durationInDays,
            features,
            currency = "usd",
            isFree = false,
            maxListings, // ✅ Added
        } = payload;
        const createdBy = adminUserId

        let stripePriceId;
        let stripeProductId;

        if (!isFree && price > 0) {
            // Create Stripe Product
            const product = await this.stripe.products.create({
                name: planName,
                description: `Subscription plan: ${planName} for ${durationInDays} days`,
            });

            // Create Stripe Price
            const stripePrice = await this.stripe.prices.create({
                product: product.id,
                unit_amount: Math.round(price * 100),
                currency: currency.toLowerCase(),
                recurring: {
                    interval: durationInDays === 30 ? "month" : "year",
                },
            });

            stripePriceId = stripePrice.id;
            stripeProductId = product.id;
        }

        await PlanDetailsModel.create({
            planName,
            price,
            durationInDays,
            features,
            currency: currency.toLowerCase(),
            createdBy,
            isFree,
            stripePriceId,
            stripeProductId,
            maxListings, // ✅ Optional
        });

        // res.status(201).json({
        //     message: "PlanDetails created",
        //     planDetails: newPlan,
        // });

    }

    async update(options: { planId: MongoObjectId, payload: any }) {
        const { payload = {}, planId } = options ?? {}
        // const id = validateObjectId(req.params.id);


        // const { planName, price, durationInDays, features, currency, isFree, maxListings } =
        //     req.body;

        const { planName, price, durationInDays, features, currency, isFree, maxListings } = payload;


        let stripePriceId = payload?.stripePriceId;
        // Find existing plan
        const existingPlan = await PlanDetailsModel.findById(planId);
        if (!existingPlan) {
            throw new NotFoundError("Plan details not found")

        }


        // FREE PLAN: Update without Stripe logic
        // if (existingPlan.isFree) {
        //   const updatedFree = await PlanDetails.findByIdAndUpdate(
        //     id,
        //     { planName, price, durationInDays, features, isFree },
        //     { new: true }
        //   );

        //   res.json({
        //     message: "Free plan updated",
        //     planDetails: updatedFree,
        //   });
        //   return;
        // }

        /**
         * ---------------------------------------------------------
         * 1. If user is making the plan FREE (isFree === true)
         * ---------------------------------------------------------
         */
        if (isFree === true) {
            const updatedFree = await PlanDetailsModel.findByIdAndUpdate(
                planId,
                {
                    planName,
                    price,
                    durationInDays,
                    features,
                    isFree: true,
                    stripeProductId: null,
                    stripePriceId: null,
                    maxListings
                    // currency: null,
                },
                { new: true }
            );
            return {
                message: "Free plan updated",
                planDetails: updatedFree,
            }

        }

        // // PAID PLAN: Proceed with Stripe
        // if (!existingPlan.stripeProductId) {
        //   res
        //     .status(400)
        //     .json({ error: "Stripe Product ID missing for paid plan" });
        //   return;
        // }


        /**
         * ---------------------------------------------------------
         * 2. If user is making the plan PAID (isFree === false)
         * ---------------------------------------------------------
         */

        // If converting from FREE → PAID → create Stripe Product if missing
        let stripeProductId = existingPlan.stripeProductId;

        if (!stripeProductId) {
            // Create new product (industry-standard)
            const newProduct = await this.stripe.products.create({
                name: planName,
            });
            stripeProductId = newProduct.id;
        }

        const isPriceChanged =
            price !== undefined && price !== existingPlan.price;
        const isDurationChanged =
            durationInDays !== undefined &&
            durationInDays !== existingPlan.durationInDays;

        // If price or duration changes → create new Stripe Price

        if (isPriceChanged || isDurationChanged) {
            // const product = await this.stripe.products.retrieve(
            //   existingPlan.stripeProductId
            // );
            const newStripePrice = await this.stripe.prices.create({
                product: stripeProductId,
                unit_amount: Math.round((price || existingPlan.price) * 100),
                currency: currency?.toLowerCase() || "inr",
                recurring: {
                    interval: durationInDays === 30 ? "month" : "year",
                },
            });
            stripePriceId = newStripePrice.id;
        }

        const updatedPaid = await PlanDetailsModel.findByIdAndUpdate(
            planId,
            {
                planName,
                price,
                durationInDays,
                features,
                isFree,
                stripeProductId,
                stripePriceId,
                currency,
                maxListings
            },
            { new: true }
        );

        return {
            message: "Paid plan updated",
            planDetails: updatedPaid,
        }
        // res.json({
        //     message: "Paid plan updated",
        //     planDetails: updatedPaid,
        // });

    }

    async delete(options: { planId: MongoObjectId }) {
        const { planId } = options ?? {}
        // const { id } = req.params;
        // if (!isValidObjectId(id)) {
        //     res.status(400).json({ error: "Invalid PlanDetails ID" });
        //     return;
        // }

        const deleted = await PlanDetailsModel.findByIdAndDelete(planId);
        if (!deleted) {
            throw new NotFoundError("Plan details not found")
        }

        if (deleted.stripePriceId) {
            await this.stripe.prices.update(deleted.stripePriceId, {
                active: false,
            });
        }

        // Deactivate Stripe product
        if (deleted.stripeProductId) {
            await this.stripe.products.update(deleted.stripeProductId, {
                active: false,
            });
        }

        // res.json({ message: "PlanDetails deleted" });

    }

    async toggleActive(options: { planId: MongoObjectId }) {
        const { planId } = options ?? {}
        // const { id } = req.params;


        const planDetails = await PlanDetailsModel.findById(planId);
        if (!planDetails) {
            throw new NotFoundError("Plan details not found")

        }

        planDetails.isActive = !planDetails.isActive;
        await planDetails.save();

        if (planDetails.stripePriceId) {
            await this.stripe.prices.update(planDetails.stripePriceId, {
                active: planDetails.isActive,
            });
        }

        // res.json({ message: "PlanDetails status updated", planDetails });

    }


}

export const planManagementService = new PlanManagementService(StripeInstance);
