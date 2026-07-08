import { Router } from "express";

import { validateZodInputDto } from "../../../middlewares/validateInputDto";

import {
    machineryUpdateSchema,
    machineryUpdateStatusQuerySchema
} from "../dto/machinery.update.dto";

import { machineryUpdateController } from "../controller/machinery.update.controller";
import { validateMachineryAccess } from "../middlewares/machinery.middleware";


const router = Router({
    mergeParams: true,
});
/* -------------------------------------------------------------------------- */
/*                     Get Machinery Update Edit Context                      */
/* -------------------------------------------------------------------------- */

router.get(
    "/edit-context",
    machineryUpdateController.getMachineryUpdateForPrefillContext
);

/* -------------------------------------------------------------------------- */
/*                    Get All Machinery Update Requests                       */
/* -------------------------------------------------------------------------- */

router.get(
    "/",
    validateZodInputDto({
        query: machineryUpdateStatusQuerySchema
    }),
    machineryUpdateController.getAllPendingUpdatesByMachineryId
);

/* -------------------------------------------------------------------------- */
/*                     Create Machinery Update Request                        */
/* -------------------------------------------------------------------------- */

router.post(
    "/",
    validateMachineryAccess((req) => req.params.machineryId),
    validateZodInputDto({
        body: machineryUpdateSchema
    }),
    machineryUpdateController.postMachineryUpdate
);

export default router;