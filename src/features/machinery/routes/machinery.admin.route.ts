import { Router } from "express";
import { validateZodInputDto } from "@/middlewares/validateInputDto";

import { machineryController } from "../controller/machinery.controller";
import { machineryMangementController } from "../controller/machinery.management.controller";
import { machineryUpdateController } from "../controller/machinery.update.controller";

import {
    machineryUpdateReviewSchema,
    machineryUpdateStatusQuerySchema,
} from "../dto/machinery.update.dto";

const router = Router();

/**
 * ============================================================================
 * Machinery Listing / Fetch
 * ============================================================================
 */

router.get(
    "/list",
    machineryController.getMachineriesForAdmin
);

/**
 * ============================================================================
 * Machinery Update Requests
 * ============================================================================
 */

router.get(
    "/update-requests",
    validateZodInputDto({
        query: machineryUpdateStatusQuerySchema,
    }),
    machineryUpdateController.getMachineryUpdateRequests
);

router.patch(
    "/update-requests/:updateId/verify",
    validateZodInputDto({
        body: machineryUpdateReviewSchema,
    }),
    machineryUpdateController.verifyMachineryUpdateById
);

router.get(
    "/:machineryId/update-requests",
    validateZodInputDto({
        query: machineryUpdateStatusQuerySchema,
    }),
    machineryUpdateController.getAllPendingUpdatesByMachineryId
);

/**
 * ============================================================================
 * Machinery Management
 * ============================================================================
 */

router.patch(
    "/:id/manage/status",
    machineryMangementController.updateMachineryStatus
);

router.patch(
    "/:id/manage/active",
    machineryMangementController.updateMachinerySuspensionStatus
);

router.patch(
    "/:id/manage/makeOfferable-auction",
    machineryMangementController.patchMakeOfferableAndAuction
);

/**
 * ============================================================================
 * Machinery Details
 * ============================================================================
 */

router.get(
    "/:id",
    machineryController.getMachineryByIdForSellerAndAdmin
);

export default router;