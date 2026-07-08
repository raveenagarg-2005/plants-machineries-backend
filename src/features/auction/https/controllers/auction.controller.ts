import { Request, Response } from "express";
import { auctionService } from "../services/auction.service";
import { validateObjectId } from "@/utils/mongo.helper";
import { auctionManagementService } from "../services/auction.management.service";

class AuctionController {

    async getAuctionsList(req: Request, res: Response) {
        const {
            limit = 10,
            page = 1,
            status,
            sortBy = "createdAt",
            sortOrder = "desc",
            searchTerm = "",
        } = req.query;
        const result = await auctionService.getAuctionsList({
            query: {
                limit,
                page,
                status,
                sortBy,
                sortOrder,
                searchTerm
            }
        })
        res.sendApiResponse({
            raw: true,
            data: result
        });


    }

    async getAuctionById(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.id, true, "Invalid auction ID");

        const result = await auctionService.getAuctionById({
            auctionId
        })

        return res.sendApiResponse({
            data: result,
            message: "Auction details fetched successfully",

        })


    }

    async updateAuction(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.id, true, "Invalid auction ID");

        const result = await auctionManagementService.updateAuction({
            auctionId,
            payload: req.body
        })

        res.json({ message: "Auction updated successfully", auction: result });

    }


    async updateApprovedAuctionStatus(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.id, true, "Invalid auction ID");

        const result = await auctionManagementService.updateApprovedAuctionStatus({
            auctionId,
            payload: req.body
        })

        return res.sendApiResponse({
            data: result
        })

    }


    async getAuctionEligibleMachineries(req: Request, res: Response) {

        const userId = req.user._id;
        const result = await auctionService.getAuctionEligibleMachineries({
            query: req.query,
            userId
        })

        res.json(result);

    }




    async getSellerAuctionsList(req: Request, res: Response) {
        const {
            limit = 10,
            page = 1,
            sortBy = "createdAt",
            sortOrder = "desc",
            searchTerm = "",
            filter,
            subFilter,
        } = req.query;

        const userId = req.user._id

        const result = await auctionService.getSellerAuctionsList({
            queryPayload: {
                limit,
                page,
                filter: filter == "all" ? undefined : filter,
                subFilter,
                sortBy,
                sortOrder,
                searchTerm
            },
            userId
        })
        res.sendApiResponse({
            raw: true,
            data: result
        });


    }





    async submitSellerAuctionRequest(req: Request, res: Response) {
        const userId = req.user._id;
        await auctionManagementService.submitSellerAuctionRequest({
            payload: req.body,
            userId
        })

        return res.sendApiResponse({
            statusCode: 201,
            message: "Auction created successfully"
        })

    }

    async resubmitSellerAuctionRequest(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.id);

        const userId = req.user._id;
        await auctionManagementService.resubmitSellerAuctionRequest({
            payload: req.body,
            userId,
            auctionId
        })

        return res.sendApiResponse({
            statusCode: 200,
            message: "Auction updated successfully"
        })

    }


    async revokeSellerAuctionRequest(req: Request, res: Response) {
        const auctionId = validateObjectId(req.params.auctionId, true, "Invalid auctionID");

        const userId = req.user._id;
        await auctionManagementService.revokeSellerAuctionRequest({
            userId,
            auctionId
        })

        return res.sendApiResponse({
            statusCode: 200,
            message: "Auction revoked successfully."
        })

    }


}

export const auctionController = new AuctionController();
