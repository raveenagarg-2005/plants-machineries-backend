import { Router } from "express";
import { dashboardAnayticController } from "../controllers/analytics.dashboard.controller";

const router = Router();

router.get(
  "/stats", dashboardAnayticController.getDashboardStatsForAdmin
);

export default router;
