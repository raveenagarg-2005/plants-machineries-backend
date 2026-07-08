import { validateObjectId } from "@/utils/mongo.helper";
import { machineryCategoryService } from "../services/machinery.category.service";
import { Request, Response } from "express";


class MachineryCategoryController {
    async createCategory(req: Request, res: Response) {

        const userId = req.user._id

        const result = await machineryCategoryService.createCategory({
            payload: req.body,
            userId
        })

        return res.sendApiResponse({
            statusCode: 201,
            data: { category: result },
            raw: true,
        })


    }

    async getCategories(req: Request, res: Response) {

        const result = await machineryCategoryService.getCategories({
            queryFilter: req.query,
        })


        return res.sendApiResponse({
            data: result,
            raw: true
        })


    }
    async updateCategory(req: Request, res: Response) {
        const userId = req.user._id

        const categoryId = validateObjectId(req.params.id, true, "Invalid Category ID");

        const result = await machineryCategoryService.updateCategory({
            categoryId,
            userId,
            payload: req.body
        })


        return res.sendApiResponse({
            data: { result },
            raw: true
        })


    }
    async deleteCategory(req: Request, res: Response) {
        const userId = req.user._id
        const categoryId = validateObjectId(req.params.id, true, "Invalid Category ID");



        await machineryCategoryService.deleteCategory({
            categoryId,
            userId,
        })

        return res.sendApiResponse({
            message: "Category deleted successfully"
        })

    }



    async getCategoryById(req: Request, res: Response) {
        const categoryId = validateObjectId(req.params.id, true, "Invalid Category ID");
        const category = await machineryCategoryService.getCategoryById({
            categoryId,
        })
        return res.sendApiResponse({
            data: category,
        })
    }
}

export const machineryCategoryController = new MachineryCategoryController();
