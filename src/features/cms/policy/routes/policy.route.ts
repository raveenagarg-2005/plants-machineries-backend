// routes/adminPrivacyPolicy.routes.ts

import { Router } from "express";
import { policyController } from "../controllers/policy.controller";
import { validateRequest } from "@/middlewares/validate";
import { privacyPolicySchema } from "@/utils/validations/privacyPolicySchema";

const router = Router();

// Create
router.post(
    "/",
    validateRequest(privacyPolicySchema),
    policyController.create
);

// Read
router.get("/", policyController.getAll);
router.get("/single", policyController.getById);
router.get("/all/active", policyController.getAllActive);

// Update
router.put(
    "/:id",
    validateRequest(privacyPolicySchema),
    policyController.update
);

// Delete
router.delete("/:id", policyController.delete);

// Dynamic routes ALWAYS at bottom
router.get("/:type", policyController.getByType);

export default router;