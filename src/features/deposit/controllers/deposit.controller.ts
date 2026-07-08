import { Request, Response } from "express";
import { depositService } from "../services/deposit.services";
class DepositController {
    async createBidderStripeDeposit(req: Request, res: Response) {
        const { amount, userId, shipping, currency, billing } = req.body;
        const result = await depositService.createBidderStripeDeposit({
            payload: { amount, userId, shipping, currency, billing }
        })
        res.json(result);

    }

    async createPayPayPaymentIntent(req: Request, res: Response) {

        const { amount, userId, currency, shipping, billing } = req.body;
        const result = await depositService.createPayPayPaymentIntent({
            payload: { amount, userId, shipping, currency, billing }
        })
        res.status(200).json(result);

    }

    async getPaymentIntentStatus(req: Request, res: Response) {
        const clientSecret = req.params.clientSecret as any

        const result = await depositService.getPaymentIntentStatus({
            clientSecret
        })
        res.json(result);
    }




}

export const depositController = new DepositController();
