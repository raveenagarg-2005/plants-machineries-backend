import { Router } from "express";
import { bidController } from "../controllers/bid.controller";

const router = Router();


router.get("/:auctionId/bids/list", bidController.getBidList);

export default router;
