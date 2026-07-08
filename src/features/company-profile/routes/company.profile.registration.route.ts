import express from "express";
import { validateRequest } from "../../../middlewares/validate";
import { becomeSellerValidationSchema } from "../../../utils/validations/becomeSellerValidationSchema";
import { companyProfileController } from "../controllers/company.profile.controller";
import { adminOnly, sellerOnly } from "@/middlewares/auth.middleware";

const router = express.Router();

// Create new seller request (admin only for this example, you can relax it if needed)
router.post(
    "/",
    sellerOnly,
    validateRequest(becomeSellerValidationSchema),
    companyProfileController.initateRequestForm
);

// Update seller request
router.put(
    "/",
    sellerOnly,
    validateRequest(becomeSellerValidationSchema),
    companyProfileController.updateRequestForm
);

router.patch(
    "/:requestId/status",
    adminOnly,
    companyProfileController.processCompanyRegistrationRequest
);



export default router;
