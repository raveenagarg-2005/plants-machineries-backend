import { MongoObjectId } from "@/types/mongo/mongo.type";
import { MachineryCategoryModel } from "../models/machinery-category/machinery.category.model";
import { validateObjectId, withMongoTransaction } from "@/utils/mongo.helper";
import { PipelineStage } from "mongoose";
import { ApiError, NotFoundError } from "@/helper/error-handler/ApiError";
import { Machinery } from "../models/machinery/machinery.model";


class MachineryCategoryService {
    async createCategory(options: { userId: MongoObjectId, payload: any }) {

        const { userId, payload = {} } = options ?? {}

        const image = validateObjectId(payload.image);

        const [category] = await withMongoTransaction(async (session) => {

            return await MachineryCategoryModel.insertWithFileSync({
                insertPayload: [{ ...payload, image }],
                session,
                uploadedBy: userId
            })

        })

        return category;
        // return res.sendApiResponse({
        //     statusCode: 201,
        //     data: { category: category },
        //     raw: true,
        // })


    }

    async getCategories(options: { queryFilter: any }) {

        const { queryFilter = {} } = options ?? {}
        // const page = parseInt(req.query.page as string, 10) || 1;
        // const limit = parseInt(req.query.limit as string, 10) || 10;
        // const skip = (page - 1) * limit;

        // const searchTerm = ((req.query.searchTerm as string) || "").trim();
        // const sortKey = (req.query.sortKey as string) || "createdAt";
        // const sortOrder = (req.query.sortOrder as string) === "asc" ? 1 : -1;

        const page = parseInt(queryFilter.page as string, 10) || 1;
        const limit = parseInt(queryFilter.limit as string, 10) || 10;

        const searchTerm = ((queryFilter.searchTerm as string) || "").trim();
        const sortKey = (queryFilter.sortKey as string) || "createdAt";
        const sortOrder = (queryFilter.sortOrder as string) === "asc" ? 1 : -1;

        const filter: any = {};
        if (searchTerm) {
            filter.name = { $regex: searchTerm, $options: "i" }; // case-insensitive search
        }

        const aggregationPipeline: PipelineStage[] = [
            { $match: filter },
            {
                $lookup: {
                    from: "subcategories",
                    localField: "subCategoryId",
                    foreignField: "_id",
                    as: "subCategory",
                },
            },
            {
                $unwind: {
                    path: "$subCategory",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $lookup: {
                    from: "files",
                    localField: "image",
                    foreignField: "_id",
                    as: "image",
                },
            },
            {
                $unwind: {
                    path: "$image",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $group: {
                    _id: "$_id",
                    name: { $first: "$name" },
                    image: { $first: "$image" },
                    createdAt: { $first: "$createdAt" },
                    updatedAt: { $first: "$updatedAt" },
                    subCategory: { $first: "$subCategory" },
                    // include other fields as needed
                },
            },
            // {
            //     $sort: { [sortKey]: sortOrder },
            // },
            // {
            //     $facet: {
            //         data: [{ $skip: skip }, { $limit: limit }],
            //         totalCount: [{ $count: "count" }],
            //     },
            // },
        ];

        // const [result] = await MachineryCategoryModel.aggregate(aggregationPipeline);
        const result = await MachineryCategoryModel.paginate(aggregationPipeline, {
            page,
            perPage: limit,
            sort: { [sortKey]: sortOrder }
        });

        return result;

        // const categories = result.data;
        // const totalCount = result.totalCount[0]?.count || 0;
        // const totalPages = Math.ceil(totalCount / limit);

        // return {
        //     data: categories,
        //     totalCount,
        //     page,
        //     totalPages,
        // }
        // return res.sendApiResponse({
        //     data: {
        //         data: categories,
        //         totalCount,
        //         page,
        //         totalPages,
        //     },
        //     raw: true
        // })


    }
    async updateCategory(options: { userId: MongoObjectId, categoryId: MongoObjectId, payload: any }) {

        const { userId, categoryId, payload } = options ?? {}

        // const categoryId = validateObjectId(req.params.id);
        // const updateData = req.body;
        const image = validateObjectId(payload.image)
        const existingCategory = await MachineryCategoryModel.findById(categoryId).select("_id image").lean();

        if (!existingCategory) {
            throw new NotFoundError("No category found to update")
        }

        const newCategory = await withMongoTransaction(async (session) => {

            const newCategory = await MachineryCategoryModel.updateWithFileSync({
                id: categoryId,
                uploadedBy: userId,
                session,
                updatePayload: { ...payload, image: image }
            })
            return newCategory
        })
        return newCategory
        // return res.sendApiResponse({
        //     data: { newCategory },
        //     raw: true
        // })


    }
    async deleteCategory(options: { userId: MongoObjectId, categoryId: MongoObjectId }) {
        const { userId, categoryId } = options ?? {}

        // const categoryId = validateObjectId(req.params.id);
        const isUsed = await Machinery.exists({ categoryId: categoryId });

        if (isUsed) {
            throw new ApiError(409, "Cannot delete category: it is in use")
        }

        await withMongoTransaction(async (session) => {

            const deletedCategory = await MachineryCategoryModel.deleteWithFileSync({
                id: categoryId,
                session,
                uploadedBy: userId
            })
            if (!deletedCategory) {
                throw new ApiError(404, "category not found to delete")
            }
        })

        // return res.sendApiResponse({
        //     message: "Category deleted successfully"
        // })

    }



    async getCategoryById(options: { categoryId: MongoObjectId }) {

        const { categoryId } = options ?? {}
        // const categoryId = validateObjectId(req.params.id);
        const category = await MachineryCategoryModel
            .findById(categoryId)
            .populate("image")
            .lean();

        if (!category) {
            throw new ApiError(404, "Category not found")
        }
        return category
        // return res.sendApiResponse({
        //     data: category,
        // })
    }
}

export const machineryCategoryService = new MachineryCategoryService();
