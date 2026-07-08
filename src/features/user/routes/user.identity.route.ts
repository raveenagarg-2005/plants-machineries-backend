import express from "express";
import { identityController } from "../controllers/user.identity.controller";
import { adminOnly } from "@/middlewares/auth.middleware";

const router = express.Router();

router.post(
    "/",
    identityController.submitIdentityForm,
);

router.get("/", identityController.getMyIdentityForm);

router.patch(
    "/verify/:verificationId",
    adminOnly,
    identityController.verifyIdentifyForm
);


export default router;
