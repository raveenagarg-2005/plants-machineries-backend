import { validateObjectId, } from "@/utils/mongo.helper";

import { Request, Response } from "express";
import { brandsService } from "../services/brand.service";
class BrandsController {
    async createBrands(req: Request, res: Response) {
        const userId = req.user._id;
        const result = await brandsService.createBrands({
            userId,
            payload: req.body
        })

        return res.sendApiResponse({
            statusCode: 201,
            data: { brand: result },
            raw: true,
        })

    }

    async getBrands(req: Request, res: Response) {
        const result = await brandsService.getBrands({
            query: req.query
        })

        return res.sendApiResponse({
            raw: true,
            data: result
        })


    }

    async getBrandsAnalytics(req: Request, res: Response) {
        const result = await brandsService.getBrandsAnalytics({
            query: req.query
        })

        return res.sendApiResponse({
            raw: true,
            data: result
        })


    }
    async getBrandById(req: Request, res: Response) {
        const brandId = validateObjectId(req.params.id);
        const result = await brandsService.getBrandById({
            brandId
        })
        if (req.sessionOptions.requestOrigin === "admin") {
            return res.sendApiResponse({
                data: result
            })
        }
        return res.sendApiResponse({
            data: { brand: result },
            raw: true
        })

    }

    async updateBrand(req: Request, res: Response) {
        const brandId = validateObjectId(req.params.id);
        const userId = req.user._id;

        const result = await brandsService.updateBrand({
            brandId,
            userId,
            payload: req.body
        })
        return res.sendApiResponse({
            data: { newBrand: result },
            raw: true,
        })

    }

    async deleteBrand(req: Request, res: Response) {
        const brandId = validateObjectId(req.params.id);
        const userId = req.user._id;


        await brandsService.deleteBrand({
            brandId,
            userId
        })

        return res.sendApiResponse({
            message: "Brand deleted successfully."
        })

    }


}

export const brandsController = new BrandsController();
