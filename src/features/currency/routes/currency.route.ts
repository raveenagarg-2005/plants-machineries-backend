import express from "express";
import { exchangeRateController } from "../controllers/currency.controller";


const router = express.Router();

router.get("/list", exchangeRateController.getExchangeRates);

export default router;
