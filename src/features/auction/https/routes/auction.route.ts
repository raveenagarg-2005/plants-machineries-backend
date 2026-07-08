import { Router } from "express";
import { auctionController } from "../controllers/auction.controller";
import bidRoutes from "@features/auction/https/routes/auction.bid.route"

const router = Router();


router.put(
    "/update/:id",
    auctionController.updateAuction
);

router.get(
    "/list",
    auctionController.getAuctionsList
);

router.get(
    "/detail/:id",
    auctionController.getAuctionById
);

router.patch(
    "/auction-detail/:id/status",
    auctionController.updateApprovedAuctionStatus
);
router.use(bidRoutes)
export default router;
