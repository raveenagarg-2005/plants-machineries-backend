import { Router } from "express";
import { paymentController } from "../controllers/payment.controller";

const router = Router();

router.post("/", paymentController.create);
router.get("/", paymentController.getAll);
router.get("/:id", paymentController.getById);
router.delete("/:id", paymentController.delete);

export default router;
