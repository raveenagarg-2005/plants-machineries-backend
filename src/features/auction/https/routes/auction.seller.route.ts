import { Router } from "express";
import { validateRequest } from "@/middlewares/validate";
import { auctionController } from "@/features/auction/https/controllers/auction.controller";
import { onlyAuctionDetailsValidationSchema } from "@/utils/validations/auctionDetailsValidationSchema";
import { bidController } from "../controllers/bid.controller";
import { bidValidationSchema } from "@/utils/validations/bidValidationSchema";
import { validateMachineryAccess } from "@/features/machinery/middlewares/machinery.middleware";

const router = Router();

/**
 * -------------------------
 * STATIC / SPECIAL ROUTES
 * -------------------------
 */

router.get(
    "/auctionable/machineries",
    auctionController.getAuctionEligibleMachineries
);

router.get(
    "/list",
    auctionController.getSellerAuctionsList
);

/**
 * -------------------------
 * CREATE / UPDATE ROUTES
 * -------------------------
 */

router.post(
    "/create",
    validateRequest(onlyAuctionDetailsValidationSchema),
    auctionController.submitSellerAuctionRequest
);

router.put(
    "/update/:id",
    validateMachineryAccess((req) => req.body.machinery),
    auctionController.resubmitSellerAuctionRequest
);


router.delete("/:auctionId/revoke", auctionController.revokeSellerAuctionRequest)

/**
 * -------------------------
 * BIDS ROUTES 
 * -------------------------
 */


router.post(
    "/:auctionId/bids/create",
    validateRequest(bidValidationSchema),
    bidController.createBid
);
router.put(
    "/:auctionId/bids/:bidId/update",
    // adminOnly,
    validateRequest(bidValidationSchema),
    bidController.updateBid
);

router.get(
    "/bids/auction-machinery-with-bids",
    bidController.machineryWithUserBids
);


/**
 * -------------------------
 * DYNAMIC ROUTES (MUST BE LAST)
 * -------------------------
 */

router.get(
    "/:id",
    auctionController.getAuctionById
);






export default router;