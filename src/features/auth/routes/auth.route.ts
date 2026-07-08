import { Router } from "express";
import { authMiddleware } from "../../../middlewares/auth.middleware";
import { authController } from "../controllers/auth.controller";
import { validateRequest } from "../../../middlewares/validate";
import { loginSchema, registrationSchema } from "../../../utils/validations/userValidationSchema";

const router = Router();

router.get("/me", authMiddleware, authController.getMe);

router.post("/login", validateRequest(loginSchema), authController.login);

router.post("/login/mobile", authController.login);
router.post("/refresh-token", authController.refreshToken);
router.post("/refresh-token/mobile", authController.refreshToken);

router.post("/logout/:deviceId", authMiddleware, authController.logout);


router.post(
    "/resend-otp",
    validateRequest(registrationSchema),
    authController.initiateSignupProcess);

router.post("/verify-otp", authController.commitSigupProcess);



router.post("/forgot-password", authController.initiateResetPassword);


router.post("/reset-password", authController.commitResetPassword);

router.post(
    "/change-password",
    authMiddleware,
    authController.changePassword
);


export default router;
