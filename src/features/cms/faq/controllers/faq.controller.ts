import { Request, Response } from "express";
import { faqService } from "../services/faq.service";
import { validateObjectId } from "@/utils/mongo.helper";

class FaqController {
    async createFaq(req: Request, res: Response) {
        const { selection_name, question_type, question, answer } = req.body

        await faqService.createFaq({
            payload: { selection_name, question_type, question, answer }
        })

        return res.sendApiResponse({
            statusCode: 201,
            message: "Faq created successfully"
        })

    }

    async updateFaq(req: Request, res: Response) {
        const { selection_name, question_type, question, answer } = req.body

        const faqId = validateObjectId(req.params.id);


        await faqService.updateFaq({
            faqId,
            payload: { selection_name, question_type, question, answer }

        })

        return res.sendApiResponse({
            message: "Faq updated successfully"
        })


    }

    async getFaqById(req: Request, res: Response) {
        const faqId = validateObjectId(req.params.id);

        const result = await faqService.getFaqById({
            faqId,

        })
        if (req.sessionOptions.requestOrigin === "admin") {
            return res.sendApiResponse({
                data: result,

            })
        }
        res.status(200).json({ success: true, faq: result });

    }

    async deleteFaq(req: Request, res: Response) {
        const faqId = validateObjectId(req.params.id);

        await faqService.deleteFaq({
            faqId,

        })

        return res.sendApiResponse({
            message: "Faq deleted successfully"
        })


    }

    async getFaqs(req: Request, res: Response) {

        const result = await faqService.getFaqs({
            queryFilter: req.query,
            requestOrigin: req.sessionOptions.requestOrigin

        })
        return res.sendApiResponse({
            data: result,
            raw: true
        })


    }
}

export const faqController = new FaqController();
