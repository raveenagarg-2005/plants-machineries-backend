import { Router } from "express";
import { machineryInquiryController } from "@/features/machinery/controller/machinery.inquiry.controller";
import { validateRequest } from "@/middlewares/validate";
import { makeOfferValidationSchema } from "@/utils/validations/makeOfferValidationSchema";


const router = Router();

router.post(
    "/",
    validateRequest(makeOfferValidationSchema),
    machineryInquiryController.createInquiry
);

router.get(
    "/my-make-offer-inquiries",
    machineryInquiryController.getAllInquiries
);
router.delete(
    "/my-make-offer-inquiries/:id",
    machineryInquiryController.deleteInquiry
);

export default router;
