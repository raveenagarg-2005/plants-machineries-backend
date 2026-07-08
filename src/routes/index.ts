import { Router } from "express";
import commonRoutes from "./common.route";
import adminRoutes from "./admin.route";
import userRoutes from "./user.route";



const router = Router();
//** All Routes */
router.use("/admin", adminRoutes);
router.use("/user", userRoutes);
router.use("/common", commonRoutes);


export default router;
