import { Router } from "express";
import { paymentWebhookController } from "../controllers/payment.webhook.controller";


const router = Router();

const rawBodyMiddleware = (req: any, _res: any, next: any) => {
    req.setEncoding("utf8");
    req.rawBody = "";
    req.on("data", (chunk: string) => {
        req.rawBody += chunk;
    });
    req.on("end", () => {
        req.body = Buffer.from(req.rawBody);
        next();
    });
};

//*
router.post("/customers", (req, res) =>
    paymentWebhookController.createCustomer(req, res,)
);
//*
router.post("/payment-methods", (req, res,) =>
    paymentWebhookController.attachPaymentMethod(req, res,)
);
router.post("/payments", (req, res,) =>
    paymentWebhookController.createPayment(req, res,)
);
router.get("/payments", (req, res,) =>
    paymentWebhookController.getAllPayments(req, res,)
);

//*
router.get("/payments/:id", (req, res,) =>
    paymentWebhookController.getPaymentById(req, res,)
);
//*
router.post("/subscriptions", (req, res,) =>
    paymentWebhookController.createSubscription(req, res,)
);


router.post("/subscriptions/cancel", (req, res,) =>
    paymentWebhookController.cancelSubscription(req, res,)
);
router.get("/subscriptions", (req, res,) =>
    paymentWebhookController.getAllSubscriptions(req, res,)
);
router.get("/subscriptions/:id", (req, res,) =>
    paymentWebhookController.getSubscriptionById(req, res,)
);
router.post("/webhook", rawBodyMiddleware, (req, res,) =>
    paymentWebhookController.handleWebhook(req, res,)
);

export default router;
