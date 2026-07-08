import { Request, Response } from "express";
import { exchangeRateService } from "../services/currency.service";
class ExchangeRateController {
    async getExchangeRates(req: Request, res: Response) {

        const baseCurrency = (req.query.base_currency || "USD") as any;

        const result = await exchangeRateService.getExchangeRates({
            baseCurrency
        })
        return res.sendApiResponse({
            data: result
        })
    }
}

export const exchangeRateController = new ExchangeRateController();
