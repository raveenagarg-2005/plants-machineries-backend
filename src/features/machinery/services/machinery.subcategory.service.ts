import mongoose, { Types } from "mongoose";
import { MachinerySubCategoryModel } from "../models/machinery-subcategory/machinery.subcategory.model";
import { ApiError, BadRequestError, NotFoundError } from "@/helper/error-handler/ApiError";
import { validateObjectId, withMongoTransaction } from "@/utils/mongo.helper";
import { MachineryCategoryModel } from "../models/machinery-category/machinery.category.model";
import { MongoObjectId } from "@/types/mongo/mongo.type";


class MachinerySubCategoryService {
    // --- Create ---
    async createSubCategory(options: { userId: MongoObjectId, payload: any }) {
        const { userId, payload = {} } = options ?? {}

        const { name, categoryId } = payload;

        // const user = req.user
        // Check for existing subcategory by name (case-insensitive)
        const existing = await MachinerySubCategoryModel.findOne({
            name: { $regex: `^${name}$`, $options: "i" },
        });

        if (existing) {
            throw new BadRequestError("Sub-category with this name already exists")
        }

        let image = payload.image
        if (image) {
            image = validateObjectId(image)
        }

        await withMongoTransaction(async (session) => {
            const [subCategory] = await MachinerySubCategoryModel.insertWithFileSync({
                insertPayload: [{ ...payload, image }],
                session,
                uploadedBy: userId
            });
            await MachineryCategoryModel.updateOne({ _id: categoryId }, {
                $push: { subCategoryId: subCategory?._id },
            }).session(session);
            return subCategory
        })


    }

    // --- Read: With Aggregation Pipeline ---
    async getSubCategories(options: { queryFilter: any }) {
        const { queryFilter = {} } = options ?? {}
        const {
            page = "1",
            limit = "10",
            searchTerm = "",
            sortKey = "createdAt",
            sortOrder = "desc",
            ids,
        } = queryFilter;

        const pageNumber = parseInt(page as string, 10);
        const pageLimit = parseInt(limit as string, 10);
        const skip = (pageNumber - 1) * pageLimit;
        const searchRegex = new RegExp((searchTerm as string).trim(), "i");

        const filter: any = {};
        if (searchTerm) {
            filter.name = { $regex: searchRegex };
        }

        let selectedSubCategories: any[] = [];
        let selectedIds: string[] = [];

        if (ids) {
            selectedIds = Array.isArray(ids)
                ? (ids as string[])
                : (ids as string).split(",");
            selectedIds = selectedIds.filter(Boolean);
            selectedSubCategories = await MachinerySubCategoryModel.find({
                _id: { $in: selectedIds },
            }).lean();
            filter._id = { $nin: selectedIds }; // exclude already selected from the rest
        }
        const [remainingSubCategories, totalCount] = await Promise.all([
            MachinerySubCategoryModel.find(filter)
                .populate("image")
                .sort({ [(sortKey || 'createdAt') as string]: sortOrder === "asc" ? 1 : -1 })
                .skip(skip)
                .limit(pageLimit)
                .lean(),
            MachinerySubCategoryModel.countDocuments(filter),
        ]);

        const allSubCategories = [...selectedSubCategories, ...remainingSubCategories];

        const subCategoryIds = allSubCategories.map(sc => sc._id);

        const usageAggregation = await MachineryCategoryModel.aggregate([
            {
                $match: {
                    subCategoryId: { $in: subCategoryIds },
                },
            },
            {
                $unwind: "$subCategoryId"
            },
            {
                $match: {
                    subCategoryId: { $in: subCategoryIds },
                },
            },
            {
                $group: {
                    _id: "$subCategoryId",
                    usedInCategories: { $addToSet: "$name" }
                }
            },
        ])

        const usageMap = Object.fromEntries(
            usageAggregation.map(u => [u._id.toString(), u.usedInCategories])
        );

        const enrichedData = allSubCategories.map(sc => ({
            ...sc,
            usedInCategories: usageMap[sc._id.toString()] ?? [],
        }));


        const hasNextPage = skip + remainingSubCategories.length < totalCount;

        return {
            data: enrichedData,
            pagination: {
                page: pageNumber,
                perPage: limit,
                totalPages: Math.ceil(totalCount / pageLimit),
                totalDocuments: selectedSubCategories.length + totalCount,
                hasNext: hasNextPage,
            },
        }


    }

    // --- Update ---
    async updateSubCategory(options: { userId: MongoObjectId, subCategoryId: MongoObjectId, payload: any }) {
        const { userId, subCategoryId, payload } = options ?? {}
        const { categoryId, ...updateData } = payload ?? {}

        // Validate Category ID if provided
        if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
            throw new BadRequestError("Invalid Category ID")
        }

        const updatedSubCategory = await withMongoTransaction(async (session) => {
            // Get existing subcategory
            const existingSub = await MachinerySubCategoryModel.findById(subCategoryId);
            if (!existingSub) {
                throw new NotFoundError("SubCategory not found")
            }

            const subCategory = await MachinerySubCategoryModel.findById(subCategoryId).lean();

            if (!subCategory) {
                throw new NotFoundError("SubCategory not found")
            }

            const updatedSubCategory = await MachinerySubCategoryModel.updateWithFileSync({
                id: subCategoryId,
                session,
                updatePayload: updateData,
                uploadedBy: userId
            })
            // --- If categoryId provided, update relations ---
            if (categoryId) {
                // Remove from previous category
                await MachineryCategoryModel.updateMany(
                    { subCategoryId: subCategoryId },
                    { $pull: { subCategoryId: subCategoryId } }
                );

                // Add to new category
                await MachineryCategoryModel.findByIdAndUpdate(categoryId, {
                    $addToSet: { subCategoryId: subCategoryId },
                });
            }
            return updatedSubCategory;
        })

        return updatedSubCategory
    }

    // --- Delete: Only if not used ---
    async deleteSubCategory(options: { userId: MongoObjectId, subCategoryId: MongoObjectId }) {
        const { subCategoryId, userId } = options ?? {}
        // Check if any category is using this subCategoryId
        const isInUse = await MachineryCategoryModel.exists({
            subCategoryId: new Types.ObjectId(subCategoryId),
        });

        if (isInUse) {
            throw new ApiError(409, "Cannot delete: SubCategory is in use by one or more categories.")
        }

        await withMongoTransaction(async (session) => {
            const deleted = await MachinerySubCategoryModel
                .deleteWithFileSync({
                    id: subCategoryId,
                    session,
                    uploadedBy: userId
                })


            if (!deleted) {
                throw new ApiError(404, "SubCategory not found or already deleted.")
            }
        })
    }

    async getSubCategoryById(options: { subCategoryId: MongoObjectId }) {
        const { subCategoryId } = options ?? {}


        const subCategory = await MachinerySubCategoryModel
            .findById(subCategoryId)
            .populate('image')
            .lean();

        if (!subCategory) {
            throw new NotFoundError("Sub-category not found")
        }

        // Fetch parent category if exists
        // Fetch categories that use this subCategoryId

        const [category, usedInCategories] = await Promise.all([
            MachineryCategoryModel.findOne({ subCategoryId }).select("name _id image").lean(),
            MachineryCategoryModel.find({ subCategoryId }).distinct("name")
        ])

        return {
            status: "success", data: {
                ...subCategory, category: category
                    ? {
                        id: category._id,
                        name: category.name,
                    }
                    : null,
                usedInCategories: usedInCategories.length > 0 ? usedInCategories : null
            }
        }
    }
}

export const machinerySubCategoryService = new MachinerySubCategoryService();
