import { Router } from "express";
import { depositController } from "../controllers/deposit.controller";


const router = Router();

router.post(
    "/paypay",
    // authMiddleware,
    depositController.createPayPayPaymentIntent
);
router.post(
    "/card",
    // authMiddleware,
    depositController.createBidderStripeDeposit
);


router.get(
    "/payment-intents/:clientSecret",
    depositController.getPaymentIntentStatus
);

export default router;
