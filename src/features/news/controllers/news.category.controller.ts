import { newsCategoryService } from "../services/news.category.service";
import { Request, Response } from "express";
import { validateObjectId } from "@/utils/mongo.helper";

class NewsCategoryController {
    async createNewsCategory(req: Request, res: Response) {

        await newsCategoryService.createNewsCategory({
            payload: req.body
        })

        return res.sendApiResponse({
            message: "News Category created successfully."
        })


    }

    async getAllNewsCategories(req: Request, res: Response) {
        const result = await newsCategoryService.getAllNewsCategories({
            queryFilter: req.query
        })

        return res.sendApiResponse({
            data: result,
            raw: true,
        })
    }

    async deleteNewsCategory(req: Request, res: Response) {
        const newCategoryId = validateObjectId(req.params.id);
        await newsCategoryService.deleteNewsCategory({
            newCategoryId
        });
        return res.sendApiResponse({
            message: "News Category deleted Sucessfully."
        })

    }

    async getNewsCategoryById(req: Request, res: Response) {
        const newsCategoryId = validateObjectId(req.params.id);
        const result = await newsCategoryService.getNewsCategoryById({
            newsCategoryId
        });

        return res.sendApiResponse({
            message: "News Category deleted Sucessfully.",
            data: result
        })
    }
}

export const newsCategoryController = new NewsCategoryController();
