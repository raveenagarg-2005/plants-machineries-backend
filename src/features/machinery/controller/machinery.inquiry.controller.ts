import { Request, Response } from "express";
import { machineryInquiryService } from "../services/machinery.inquiry.service";
import { validateObjectId } from "@/utils/mongo.helper";

class MachineryInquiryController {
    // Create new inquiry (make-offer or availability)
    async createInquiry(req: Request, res: Response) {

        const {
            fullName,
            email,
            phoneNumber,
            country,
            mode_type,
            offerPrice,
            message,
            machinery_id,
        } = req.body;

        await machineryInquiryService.createInquiry({
            payload: {
                fullName,
                email,
                phoneNumber,
                country,
                mode_type,
                offerPrice,
                message,
                machinery_id,
            }
        })

        return res.sendApiResponse({
            statusCode: 201,
            message: "Inquiry submitted successfully"
        })

    }

    // Get all inquiries (admin)
    async getAllInquiries(req: Request, res: Response) {
        const userId = req.user?._id;
        const mode_type = req.query.mode_type || "make-offer";
        const result = await machineryInquiryService.getAllInquiries({
            modeType: mode_type as any,
            userId
        })
        res.status(200).json(result);
    }
    async getSellerAllInquiries(req: Request, res: Response) {

        const mode_type = req.query.mode_type || "make-offer";
        const machineryId = validateObjectId(req.params.machineryId)
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;

        const result = await machineryInquiryService.getSellerAllInquiries({
            modeType: mode_type as any,
            machineryId,
            limit,
            page
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })
    }
    // Get a single inquiry by ID
    async getInquiryById(req: Request, res: Response) {
        const inquiryId = validateObjectId(req.params.id);
        const result = await machineryInquiryService.getInquiryById({
            inquiryId
        })

        return res.sendApiResponse({ data: result, raw: true })

    }

    // Delete an inquiry (admin or user)
    async deleteInquiry(req: Request, res: Response) {
        const inquiryId = validateObjectId(req.params.id);
        await machineryInquiryService.deleteInquiry({
            inquiryId
        })
        return res.sendApiResponse({
            message: "Inquiry deleted successfully"
        })
    }
}

export const machineryInquiryController = new MachineryInquiryController();
