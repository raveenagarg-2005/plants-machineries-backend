import { Router } from "express";
import { contactSupportController } from "../controllers/support.contact.controller";

const router = Router();


router.get(
    "/list",
    contactSupportController.getContactUs
);

export default router;
