import { MongoObjectId } from "../../../types/mongo/mongo.type";
import { withMongoTransaction, validateObjectId } from "../../../utils/mongo.helper";
import { BlogCategoryModel } from "../models/blog.category.model";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { createFileLookupPipeline } from "@/helper/pipeline/pipeline.builder.helper";

class BlogCategoryService {
    // Create new blog category
    async createBlogCategory(options: {
        adminUserId: MongoObjectId,
        payload: {
            heading: string,
            sub_heading: string,
            thumbnail: MongoObjectId
        }
    }) {
        const { adminUserId, payload } = options ?? {}
        const { heading, sub_heading, thumbnail } = payload ?? {}
        // const { heading, sub_heading } = req.body;

        const category = await withMongoTransaction(async (session) => {

            const [category] = await BlogCategoryModel.insertWithFileSync({
                insertPayload: [{
                    heading,
                    sub_heading,
                    thumbnail,
                }],
                session,
                uploadedBy: adminUserId
            })

            return category;
        });

        return category;
        // return res.sendApiResponse({
        //     statusCode: 201,
        //     data: { category },
        //     message: "Category created successfully."
        // });
    }
    // Get blog categories with optional filtering
    async getBlogCategories(options: { page: number, limit: number, query: { heading?: any }, requestOrigin?: any }) {
        const { page, limit, query, requestOrigin } = options ?? {}
        const { heading } = query ?? {}

        const skip = (page - 1) * limit;
        const queryFilter: any = {};

        if (heading) queryFilter.heading = new RegExp(heading as string, "i");
        if (requestOrigin === "admin") {
            return await BlogCategoryModel.paginate([
                {
                    $match: queryFilter
                },
                ...(createFileLookupPipeline({
                    localField: "thumbnail",
                    unwind: true
                }))
            ], {
                page,
                perPage: limit,
                sort: { createdAt: -1 }
            })
        }

        const [categories, total] = await Promise.all([
            BlogCategoryModel.find(queryFilter)
                .populate('thumbnail')
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1 }),
            BlogCategoryModel.countDocuments(queryFilter),
        ]);

        return {
            status: "success",
            data: categories,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        }
    }

    // Update blog category
    async updateBlogCategory(options: {
        blogCategoryId: MongoObjectId,
        adminUserId: MongoObjectId,
        payload: {
            heading: string,
            sub_heading: string,
            thumbnail: string
        }
    }) {
        const { blogCategoryId, adminUserId, payload } = options ?? {}
        const { heading, sub_heading, thumbnail } = payload ?? {}
        // const user = req.user;
        // const { id } = req.params;
        // const { heading, sub_heading } = req.body;
        const thumbnailId = validateObjectId(thumbnail);

        const updatedBlogCategory = await withMongoTransaction(async (session) => {

            const existingCategory = await BlogCategoryModel.findById(blogCategoryId)
                .select("_id")
                .session(session);

            if (!existingCategory) {
                throw new ApiError(404, "Blog not found");
            }
            const updatedCategory = await BlogCategoryModel.updateWithFileSync({
                id: blogCategoryId,
                session,
                updatePayload: { heading, sub_heading, thumbnail: thumbnailId },
                uploadedBy: adminUserId
            })

            return updatedCategory;
        });
        return updatedBlogCategory;
        // return res.sendApiResponse({
        //     data: { category: updatedBlogCategory },
        //     raw: true
        // });
    }

    // Delete blog category
    async deleteBlogCategory(options: { blogCategoryId: MongoObjectId, adminUserId: MongoObjectId }) {
        const { adminUserId, blogCategoryId } = options ?? {}
        // const user = req.user;
        // const blogId = validateObjectId(req.params.id);

        await withMongoTransaction(async (session) => {
            await BlogCategoryModel.deleteWithFileSync({
                id: blogCategoryId,
                session,
                uploadedBy: adminUserId
            })

        });

        // return res.sendApiResponse({
        //     message: "Blog Category deleted successfully."
        // });
    }
}

export const blogCategoryService = new BlogCategoryService();
