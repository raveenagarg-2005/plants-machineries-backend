import { Request, Response } from "express";
import { validateObjectId } from "../../../utils/mongo.helper";
import { machineryService } from "../services/machinery.service";


class MachineryControllerClass {
    async getMachineries(req: Request, res: Response) {

        const userId = req.user?._id
        const result = await machineryService.getMachineries(userId, req.query)

        return res.sendApiResponse({
            data: result,
            raw: true
        })

    }

    async getAuctionsWithMachineryDetails(req: Request, res: Response) {

        const {
            page = "1",
            limit = "10",
            sortKey = "createdAt",
            sortOrder = "desc",
            searchTerm,
            status,
            auctionType,
            approvedByAdmin,
            isSold,
            seller_id,
        } = req.query
        const result = await machineryService.getAuctionsWithMachineryDetails({
            page,
            limit,
            sortKey,
            sortOrder,
            searchTerm,
            status,
            auctionType,
            approvedByAdmin,
            isSold,
            seller_id,
        })
        return res.sendApiResponse({
            data: result,
            raw: true
        })

    }

    async getMachineryById(req: Request, res: Response) {
        const user = req.user
        const machineryId = validateObjectId(req.params.machineryId)
        const result = await machineryService.getMachineryById({
            machineryId,
            bidderId: user?._id

        })

        return res.sendApiResponse({
            data: result,
        })


    }


    //seller controllers

    async getSellerMachineries(req: Request, res: Response) {
        const sellerUserId = req.user?._id;

        const result = await machineryService.getSellerMachineries({
            sellerUserId,
            query: req.query as any
        })

        return res.sendApiResponse({
            raw: true,
            data: result,
        })
    }
    async getSellerSoldMachineries(req: Request, res: Response) {
        const sellerUserId = req.user?._id;

        const result = await machineryService.getSellerSoldMachineries({
            sellerUserId,
            query: req.query as any,
            paginationMeta: req.pagination
        })

        return res.sendApiResponse({
            raw: true,
            data: result,
        })
    }


    //admin and seller controller
    async getMachineryByIdForSellerAndAdmin(req: Request, res: Response) {
        const userId = req.user?._id;
        const machineryId = validateObjectId(req.params.id);

        const result = await machineryService.getMachineryByIdForSellerAndAdmin({
            userId,
            machineryId
        })
        return res.sendApiResponse({
            data: result
        });
    }

    //admin
    async getMachineriesForAdmin(req: Request, res: Response) {
        const result = await machineryService.getMachineriesForAdmin({
            query: req.query
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })
    }
}


const machineryController = new MachineryControllerClass();

export { machineryController };
