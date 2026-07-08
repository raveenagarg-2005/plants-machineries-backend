import { Router } from "express";
import { policyController } from "../controllers/policy.controller";


const router = Router();


router.get("/all/active", policyController.getAllActive);
router.get("/:type", policyController.getByType);

export default router;