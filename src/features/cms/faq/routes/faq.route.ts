import express from "express";
import { faqController } from "../controllers/faq.controller";
import { validateRequest } from "@/middlewares/validate";
import { faqValidationSchema } from "@/utils/validations/faqValidationSchema";
import { adminOnly } from "@/middlewares/auth.middleware";

const router = express.Router();

// Get all FAQs
router.get("/", faqController.getFaqs);


router.get("/list", faqController.getFaqs);

router.use(adminOnly)
// Get single FAQ
router.get("/:id", faqController.getFaqById);

// Create FAQ
router.post(
    "/",
    validateRequest(faqValidationSchema),
    faqController.createFaq
);

// Update FAQ
router.put(
    "/:id",
    validateRequest(faqValidationSchema),
    faqController.updateFaq
);

// Delete FAQ
router.delete("/:id", faqController.deleteFaq);

export default router;