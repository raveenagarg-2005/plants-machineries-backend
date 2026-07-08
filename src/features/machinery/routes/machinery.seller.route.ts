import { validateRequest } from "@/middlewares/validate";
import { Router } from "express";
import { machineryController } from "@/features/machinery/controller/machinery.controller"
import { machineryValidationSchema } from "@/utils/validations/machineryValidation";
import { machineryMangementController } from "../controller/machinery.management.controller";
import { machineryInquiryController } from "../controller/machinery.inquiry.controller";
import { validateMachineryAccess } from "../middlewares/machinery.middleware";
import { authorizeSubscription } from "@/features/subscription/middlewares/subscription.middleware";
const router = Router();

router.post(
    "/",
    authorizeSubscription({ checkListings: true }),
    validateRequest(machineryValidationSchema),
    machineryMangementController.createSellerMachinery
);

router.get("/list", machineryController.getSellerMachineries);

router.get("/sold-listings", machineryController.getSellerSoldMachineries);

router.get(
    "/:machineryId/inquiries",
    machineryInquiryController.getSellerAllInquiries
);

router.patch(
    "/:machineryId/mark-as-sold",
    validateMachineryAccess((req) => req.params.machineryId),
    machineryMangementController.markSellerMachineryAsSold
);

router.put(
    "/:id",
    validateMachineryAccess((req) => req.params.id),
    validateRequest(machineryValidationSchema),
    machineryMangementController.updateSellerMachinery
);

router.get(
    "/:id",
    machineryController.getMachineryByIdForSellerAndAdmin
);

export default router;
