import { Request, Response } from "express";
import { contactSupportService } from "../services/support.contact.service";

class ContactSupportController {
    async createContactUs(req: Request, res: Response) {

        await contactSupportService.createContactUs({
            payload: req.body
        })
        return res.sendApiResponse({
            statusCode: 201,

        })
    }

    async getContactUs(req: Request, res: Response) {

        const result = await contactSupportService.getContactUs({
            queryFilter: req.query
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })

    }
}

export const contactSupportController = new ContactSupportController();
