import { Request, Response } from "express";
import { newsletterSubscribeService } from "../services/newsletter.subscriber.service";
import { validateObjectId } from "@/utils/mongo.helper";

class NewsletterSubscribeController {


    async create(req: Request, res: Response) {


        const result = await newsletterSubscribeService.create({
            payload: {
                email: req.body?.email,
                source: req.body.source,
            }
        })


        return res.sendApiResponse({
            message: result.message
        })
    }


    async list(req: Request, res: Response) {

        const result = await newsletterSubscribeService.list({
            queryFilter: req.query
        })


        res.sendApiResponse({
            raw: true,
            data: result
        })


    }

    async remove(req: Request, res: Response) {
        const subscriberId = validateObjectId(req.params.id, true, "Invalid subscriber ID");

        await newsletterSubscribeService.remove({
            subscriberId
        })

        return res.sendApiResponse({
            message: "Newsletter subscription removed."
        })

    }
};


export const newsletterSubscribeController = new NewsletterSubscribeController();