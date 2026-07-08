// routes/subscription.routes.ts
import { Router } from "express";
import { planManagementController } from "../controller/plan.mangement.controller";
import { planController } from "../controller/plan.controller";


const router = Router();


router.post(
    "/",
    planManagementController.create
);

router.get("/", planController.getAllPlansForAdmin);
router.get("/:planId", planController.getPlansById);

router.put(
    "/:planId",
    planManagementController.update
);


router.delete(
    "/:planId",
    planManagementController.delete
);

router.patch(
    "/:planId/toggle",
    planManagementController.toggleActive
);

export default router;
