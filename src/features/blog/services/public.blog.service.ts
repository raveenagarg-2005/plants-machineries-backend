import { BlogCategoryModel } from "../models/blog.category.model";
import { Blog } from "../models/blog.model";
import type { PipelineStage } from "mongoose";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { MongoObjectId } from "../../../types/mongo/mongo.type";

class PublicBlogService {
    async getBlogList(options: { page: number, limit: number, query: Partial<{ title: any, category: any, tags: any }> }) {

        const { limit, page, query } = options ?? {};
        const { category, title, tags } = query ?? {};
        // const page = parseInt(req.query.page as string) || 1;
        // const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        // const { title, category, tags } = req.query;
        const filterQuery: any = {};

        const tagArray = typeof tags === "string" ? tags.split(",") : [];

        if (title) filterQuery.title = new RegExp(title as string, "i");
        if (category) filterQuery.category = category;
        if (tagArray.length) {
            filterQuery.tags = { $in: tagArray };
        }

        const [blogs, total] = await Promise.all([
            Blog.find(filterQuery)
                .populate("category", "heading")
                .populate("author", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Blog.countDocuments(filterQuery),
        ]);

        return {
            success: true,
            data: blogs,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        }
        // res.status(200).json({
        //     success: true,
        //     data: blogs,
        //     totalCount: total,
        //     page,
        //     totalPages: Math.ceil(total / limit),
        // });

    }

    // Get blog categories with optional filtering
    async getBlogCategories(options: { page: number, limit: number }) {
        const { limit, page } = options ?? {}
        // const page = parseInt(req.query.page as string, 10) || 1;
        // const limit = parseInt(req.query.limit as string, 10) || 10;
        const skip = (page - 1) * limit;

        const aggregationPipeline: PipelineStage[] = [
            { $sort: { createdAt: -1 } },
            {
                $facet: {
                    data: [

                        { $skip: skip },

                        {
                            $lookup: {
                                from: "files",
                                localField: "thumbnail",
                                foreignField: "_id",
                                as: "thumbnail",
                            },
                        },
                        {
                            $unwind: {
                                path: "$thumbnail",
                                preserveNullAndEmptyArrays: true
                            }
                        },

                        { $limit: limit }],
                    totalCount: [{ $count: "count" }],
                },
            },
            {
                $addFields: {
                    total: {
                        $ifNull: [{ $arrayElemAt: ["$totalCount.count", 0] }, 0],
                    },
                },
            },
        ];

        const result = await BlogCategoryModel.aggregate(aggregationPipeline);
        const categories = result[0].data;
        const total = result[0].total;

        return {
            status: "success",
            data: categories,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        }
        // res.status(200).json({
        //     status: "success",
        //     data: categories,
        //     totalCount: total,
        //     page,
        //     totalPages: Math.ceil(total / limit),
        // });

    }

    // Get all blogs for a specific category
    async getBlogsByCategory(options: { page: number, limit: number, heading: any }) {
        const { limit, page, heading } = options ?? {};

        // const { heading } = req.params;
        // const page = parseInt(req.query.page as string, 10) || 1;
        // const limit = parseInt(req.query.limit as string, 10) || 10;
        const skip = (page - 1) * limit;

        // Match the category using heading (case-insensitive)
        const category = await BlogCategoryModel.findOne({
            heading: new RegExp(heading, "i"),
        });

        if (!category) {
            throw new ApiError(404, "Category not found")
        }

        const aggregationPipeline: PipelineStage[] = [
            { $match: { category: category._id } },
            { $sort: { createdAt: -1 } },
            {
                $facet: {
                    data: [
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $lookup: {
                                from: "blogcategories",
                                localField: "category",
                                foreignField: "_id",
                                as: "category",
                            },
                        },
                        { $unwind: "$category" },
                        {
                            $lookup: {
                                from: "users",
                                localField: "author",
                                foreignField: "_id",
                                as: "author",
                            },
                        },
                        {
                            $lookup: {
                                from: "files",
                                localField: "thumbnail",
                                foreignField: "_id",
                                as: "thumbnail",
                            },
                        },
                        {
                            $unwind: {
                                path: "$thumbnail",
                                preserveNullAndEmptyArrays: true
                            }
                        },

                        { $unwind: "$author" },
                        {
                            $project: {
                                title: 1,
                                content: 1,
                                thumbnail: 1,
                                createdAt: 1,
                                category: {
                                    heading: "$category.heading",
                                    sub_heading: "$category.sub_heading",
                                    _id: "$category._id",
                                },
                                author: { name: "$author.name", _id: "$author._id" },
                            },
                        },
                    ],
                    totalCount: [{ $count: "count" }],
                },
            },
            {
                $addFields: {
                    total: {
                        $ifNull: [{ $arrayElemAt: ["$totalCount.count", 0] }, 0],
                    },
                },
            },
        ];

        const result = await Blog.aggregate(aggregationPipeline);
        const blogs = result[0].data;
        const total = result[0].total;

        return {
            success: true,
            data: blogs,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        }
        // res.status(200).json({
        //     success: true,
        //     data: blogs,
        //     totalCount: total,
        //     page,
        //     totalPages: Math.ceil(total / limit),
        // });

    }

    // Get blog by heading (title)
    async getBlogByHeading(options: { heading: any }) {
        const { heading } = options ?? {}
        // const { heading } = req.params;

        const blog = await Blog.findOne({ title: new RegExp(heading, "i") })
            .populate("category thumbnail")
            .populate("author", "name")
            .lean();

        if (!blog) {
            throw new ApiError(404, "Blog not found")
        }

        return blog
        // res.status(200).json({ success: true, blog });

    }

    // Search blogs by tag(s)
    async searchBlogsByTags(options: { tags: any, }) {
        // const { tags } = req.query; // Expects comma-separated string or array
        const { tags } = options ?? {}
        const tagArray = typeof tags === "string" ? tags.split(",") : [];

        if (!tagArray.length) {
            throw new ApiError(400, "No tags provided")
        }

        const blogs = await Blog.find({ tags: { $in: tagArray } })
            .populate("category", "heading")
            .populate("thumbnail")
            .populate("author", "name")
            .sort({ createdAt: -1 })
            .lean();

        return blogs
        // res.status(200).json({ success: true, data: blogs });

    }

    async toggleBlogLike(options: { blogId: MongoObjectId, userId: any, ipAddress: any, }) {
        const { blogId, ipAddress, userId } = options ?? {}

        const blog = await Blog.findById(blogId);
        if (!blog) {
            throw new ApiError(404)

        }

        let index = -1;

        if (userId) {
            index = blog.likes.findIndex(
                (like) => like.user?.toString() === userId
            );
        } else {
            index = blog.likes.findIndex((like) => like.ipAddress === ipAddress);
        }

        if (index > -1) {
            blog.likes.splice(index, 1); // Dislike
        } else {
            blog.likes.push(
                userId
                    ? { user: userId }
                    : { ipAddress }
            );
        }

        await blog.save();

        return {
            message: index > -1 ? "Disliked" : "Liked",
            totalLikes: blog.likes.length,
        }

    }
}

export const publicBlogService = new PublicBlogService();
