import axios from "axios";
import { BadRequestError } from "@/helper/error-handler/ApiError";

class ExchangeRateService {
    async getExchangeRates(options: { baseCurrency: string }) {
        const { baseCurrency = "USD" } = options ?? {}
        // const base_currency = req.query.base_currency || "USD";

        if (!baseCurrency) {
            throw new BadRequestError("Base currency is required")

        }
        const response = await axios.get(
            `https://api.exchangerate-api.com/v4/latest/${baseCurrency}`
        );

        return response.data

    }
}

export const exchangeRateService = new ExchangeRateService();
