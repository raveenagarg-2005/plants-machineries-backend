import { Router } from "express";
import { machineryController } from "../controller/machinery.controller";

const router = Router();

/* -------------------------------------------------------------------------- */
/*                               Machinery Routes(PUBLIC)                             */
/* -------------------------------------------------------------------------- */

router.get(
    "/list",
    machineryController.getMachineries
);

router.get(
    "/auctions-with-machinery",
    machineryController.getAuctionsWithMachineryDetails
);

router.get(
    "/:machineryId",
    machineryController.getMachineryById
);

export default router;