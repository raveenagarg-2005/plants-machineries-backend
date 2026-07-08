import { Request, Response } from "express";
import { validateObjectId } from "@/utils/mongo.helper";
import { machinerySubCategoryService } from "../services/machinery.subcategory.service";


class MachinerySubCategoryController {
    // --- Create ---
    async createSubCategory(req: Request, res: Response) {
        const userId = req.user._id
        await machinerySubCategoryService.createSubCategory({
            payload: req.body,
            userId
        })

        return res.sendApiResponse({
            statusCode: 201,
            message: "subcategory created successfully"
        })

    }

    // --- Read: With Aggregation Pipeline ---
    async getSubCategories(req: Request, res: Response) {

        const result = await machinerySubCategoryService.getSubCategories({
            queryFilter: req.query,
        })

        res.status(200).json(result);

    }

    // --- Update ---
    async updateSubCategory(req: Request, res: Response) {
        const userId = req.user._id;
        const subCategoryId = validateObjectId(req.params.subCategoryId, true, "Invalid subcategory ID");

        const result = await machinerySubCategoryService.updateSubCategory({
            subCategoryId,
            payload: req.body,
            userId
        })

        return res.sendApiResponse({
            statusCode: 200,
            data: result,
        });

    }

    // --- Delete: Only if not used ---
    async deleteSubCategory(req: Request, res: Response) {

        const userId = req.user._id;
        const subCategoryId = validateObjectId(req.params.subCategoryId, true, "Invalid subcategory ID");

        await machinerySubCategoryService.deleteSubCategory({
            subCategoryId,
            userId
        })
        return res.sendApiResponse({
            message: "SubCategory deleted successfully.",
        })


    }

    async getSubCategoryById(req: Request, res: Response) {
        const subCategoryId = validateObjectId(req.params.id, true, "Invalid subcategory ID");


        const result = await machinerySubCategoryService.getSubCategoryById({
            subCategoryId,
        })


        res.status(200).json(result);

    }
}

export const machinerySubCategoryController = new MachinerySubCategoryController();
