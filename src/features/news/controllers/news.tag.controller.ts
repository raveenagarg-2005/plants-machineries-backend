import { Request, Response } from "express";
import { newsTagService } from "../services/news.tag.service";
import { validateObjectId } from "@/utils/mongo.helper";
class NewsTagController {
    async create(req: Request, res: Response) {
        const result = await newsTagService.create({
            payload: req.body
        })
        return res.sendApiResponse({
            data: result,
            statusCode: 201
        })

    }

    async getAll(req: Request, res: Response) {
        const result = await newsTagService.getAll({
            queryFilter: req.query
        })

        res.json(result);

    }

    async delete(req: Request, res: Response) {
        const newsTagId = validateObjectId(req.params.id, true, "Invalid News Tag ID");
        await newsTagService.delete({
            newsTagId
        })
        return res.sendApiResponse({
            message: "News Tag deleted successfully."
        })

    }
}

export const newsTagController = new NewsTagController();
