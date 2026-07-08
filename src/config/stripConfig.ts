import Stripe from "stripe";

import { ENV } from "./env.config";

export const stripConfig = {
  stripeSecretKey: ENV.STRIPE_SECRET_KEY || "",
  stripeWebhookSecret: ENV.STRIPE_WEBHOOK_SECRET || "",
  redisConfig: {
    host: ENV.REDIS_HOST || "localhost",
    port: parseInt("6379"),
    password: ENV.REDIS_PASSWORD || undefined,
  },
};

export const StripeInstance = new Stripe(stripConfig.stripeSecretKey, {
  apiVersion: "2025-12-15.clover" as Stripe.LatestApiVersion,
});

export type StripeInstanceType = typeof StripeInstance
export type stripConfigType = typeof stripConfig
