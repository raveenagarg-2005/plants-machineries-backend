import { Request, Response } from "express";
import { bidService } from "../services/auction.bid.service";
import { validateObjectId } from "@/utils/mongo.helper";

class BidController {

    async createBid(req: Request, res: Response) {
        const userId = req.user._id;
        const auctionId = validateObjectId(req.params.auctionId)
        const result = await bidService.createBid({
            auctionId,
            userId,
            payload: {
                amount: req.body?.amount
            }
        })

        return res.sendApiResponse({
            data: result,
            raw: true,
            message: "Bid placed successfully"
        })


    }

    async updateBid(req: Request, res: Response) {
        const userId = req.user._id;
        const auctionId = validateObjectId(req.params.auctionId, true, "Invalid auction Id")
        const bidId = validateObjectId(req.params.bidId, true, "Invalid bid Id")



        const result = await bidService.updateBid({
            auctionId,
            bidId,
            payload: {
                amount: req.body?.amount
            },
            userId
        })

        res.json(result);

    }

    async getBidList(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.auctionId)

        const result = await bidService.getBidList({
            auctionId,
            queryPayload: req.query,
            requestOrigin: req.sessionOptions.requestOrigin
        })
        res.sendApiResponse({
            data: result,
            raw: true
        })

    }

    async machineryWithUserBids(req: Request, res: Response) {
        const userId = req.user._id

        const result = await bidService.machineryWithUserBids({
            userId

        })

        res.json(result)

    }
}

export const bidController = new BidController();