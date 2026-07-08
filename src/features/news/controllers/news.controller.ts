import { BadRequestError } from "@/helper/error-handler/ApiError";
import { newsService } from "../services/news.service";
import { Request, Response } from "express";
import { validateObjectId } from "@/utils/mongo.helper";


class NewsController {

    async getAll(req: Request, res: Response) {
        const result = await newsService.getAll({
            queryFilter: req.query
        })

        return res.sendApiResponse({
            raw: true,
            data: result
        })
    }

    async getByHeading(req: Request, res: Response) {
        const { heading } = req.params;

        if (!heading) {
            throw new BadRequestError("Heading is required")
        }

        const result = await newsService.getByHeading({
            heading
        })
        res.json(result);

    }

    async getHomepageNews(req: Request, res: Response) {
        const result = await newsService.getHomepageNews()
        return res.sendApiResponse({
            data: result
        })

    }






    async createNews(req: Request, res: Response) {
        const userId = req.user._id;
        const result = await newsService.createNews({
            payload: req.body,
            userId
        })
        return res.sendApiResponse({
            data: { news: result },
            statusCode: 201,
            message: "News created successfully.",
            raw: true
        })
    }

    async getById(req: Request, res: Response) {
        const newsId = validateObjectId(req.params.id);

        const result = await newsService.getById({
            newsId
        })

        return res.sendApiResponse({
            data: result
        })
    }

    async delete(req: Request, res: Response) {
        const userId = req.user._id;

        const newsId = validateObjectId(req.params.id, true, "Invalid news ID");


        await newsService.delete({
            newsId,
            userId
        })

        return res.sendApiResponse({ message: "News deleted successfully" });

    }

    async update(req: Request, res: Response) {
        const userId = req.user._id;

        const newsId = validateObjectId(req.params.id, true, "Invalid news ID");

        const updatedNews = await newsService.update({
            newsId,
            payload: req.body,
            userId

        })

        res.sendApiResponse({ message: "News updated", data: updatedNews });

    }

}

export const newsController = new NewsController();

