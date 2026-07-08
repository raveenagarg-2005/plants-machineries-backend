import { validateRequest } from "@/middlewares/validate";
import { contactUsSchema } from "@/utils/validations/contactUsValidateionSchema";
import { Router } from "express";
import { contactSupportController } from "../controllers/support.contact.controller";


const router = Router();

router.post(
    "/send",
    validateRequest(contactUsSchema),
    contactSupportController.createContactUs
);



export default router;
