
import { validateObjectId } from "@/utils/mongo.helper";
import { machineryMangementService } from "../services/machinery.management.service";
import { Request, Response } from "express";

class MachineryMangementController {

    async updateMachineryStatus(req: Request, res: Response) {
        const machineryId = validateObjectId(req.params.id);
        const { allowForListingStatus, rejectReason } = req.body;

        const result = await machineryMangementService.updateMachineryStatus({
            machineryId,
            updatePayload: { allowForListingStatus, rejectReason }
        })

        return res.sendApiResponse({
            data: result,
            message: "Machinery status updated successfully",

        })


    }

    async patchMakeOfferableAndAuction(req: Request, res: Response) {
        const machineryId = validateObjectId(req.params.id);
        const { isMakeOfferable, isAuctionAllow, isPremium } = req.body;


        const { message } = await machineryMangementService.patchMakeOfferableAndAuction({
            machineryId,
            updatePayload: { isMakeOfferable, isAuctionAllow, isPremium }
        })


        return res.sendApiResponse({
            message
        })

    }

    async updateMachinerySuspensionStatus(req: Request, res: Response) {
        const machineryId = validateObjectId(req.params.id);
        const { isActive } = req.body;
        // const id = validateObjectId(req.params.id);

        const result = await machineryMangementService.updateMachinerySuspensionStatus({
            machineryId,
            updatePayload: { isActive }
        })


        return res.sendApiResponse({
            message: `Machinery ${isActive ? "activated" : "deactivated"
                } successfully`,
            data: result,
        })


    };


    async createSellerMachinery(req: Request, res: Response) {

        const result = await machineryMangementService.createSellerMachinery({
            sellerUserId: req.user?._id,
            payload: req.body
        })

        return res.sendApiResponse({
            statusCode: 201,
            data: result,
        });
    }

    async updateSellerMachinery(req: Request, res: Response) {

        const sellerUserId = req.user._id;
        const machineryId = validateObjectId(req.params.id);

        await machineryMangementService.updateSellerMachinery({
            machineryId,
            payload: req.body,
            sellerUserId
        })

        return res.sendApiResponse({ message: "Machinary Updated Successfully" });
    }

    async markSellerMachineryAsSold(req: Request, res: Response) {

        const sellerUserId = req.user._id;
        const machineryId = validateObjectId(req.params.machineryId);

        await machineryMangementService.markSellerMachineryAsSold({
            machineryId,
            sellerUserId
        })

        return res.sendApiResponse({ message: "Machinary marked as sold successfully" });
    }
}



export const machineryMangementController = new MachineryMangementController();
