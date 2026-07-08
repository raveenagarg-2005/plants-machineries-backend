import { Router } from "express";
import { planController } from "../controller/plan.controller";
const router = Router();



router.get("/", planController.getAllPlans);

router.get("/:planId", planController.getPlansById);
export default router;
