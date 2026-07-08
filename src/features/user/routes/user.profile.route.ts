import { Router } from "express";

import { userController } from "@/features/user/controllers/user.controller";
const router = Router();

router.put("/update", userController.updateMyProfile);


export default router;
