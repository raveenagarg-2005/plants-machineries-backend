import { Blog } from "../models/blog.model";
import { BlogCategoryModel } from "../models/blog.category.model";
import { ApiError } from "../../../helper/error-handler/ApiError";
import { withMongoTransaction, validateObjectId } from "../../../utils/mongo.helper";
import { MongoObjectId } from "../../../types/mongo/mongo.type";
import mongoose from "mongoose";
import { createFileLookupPipeline, createLookupPipeline } from "@/helper/pipeline/pipeline.builder.helper";

class BlogService {
    // Create a new blog
    async createBlog(options: {
        adminUserId: MongoObjectId,
        payload: {
            title: any,
            content: any,
            tags: any,
            author: any,
            category: any,
            video_url: any
            thumbnail: any
        }
    }) {
        const { adminUserId, payload } = options
        const { title, content, tags, author, category, video_url } = payload ?? {}
        const thumbnail = validateObjectId(payload.thumbnail);

        const newBlog = await withMongoTransaction(async (session) => {

            const existingCategory = await BlogCategoryModel.findById(category)
                .select("_id")
                .session(session);
            if (!existingCategory) {
                throw new ApiError(404, "Invalid category ID");
            }
            const [blog] = await Blog.insertWithFileSync({
                insertPayload: [{
                    title,
                    thumbnail,
                    content,
                    tags,
                    author,
                    category,
                    video_url,
                }],
                session,
                uploadedBy: adminUserId,
            }
            );
            return blog;
        });

        return newBlog;
        // return res.sendApiResponse({
        //     data: { blog: newBlog },
        //     raw: true
        // });
    }

    async getBlogs(options: {
        page: number;
        limit: number;
        query: Partial<{ title: any; category: any }>;
        requestOrigin?: any
    }) {
        const { limit, page, query, requestOrigin } = options ?? {};
        const { category, title } = query ?? {};

        const skip = (page - 1) * limit;

        const queryFilter: any = {};

        if (title) {
            queryFilter.title = new RegExp(title, "i");
        }

        if (category && mongoose.Types.ObjectId.isValid(category)) {
            queryFilter.category = category;
        }

        if (requestOrigin === "admin") {

            return await Blog.paginate([
                {
                    $match: queryFilter
                },
                ...(createLookupPipeline({
                    from: "users",
                    localField: "author",
                    unwind: true,
                    lookupProject: {
                        firstName: 1,
                        email: 1
                    }
                })),
                ...(createLookupPipeline({
                    from: "categories",
                    localField: "category",
                    unwind: true,
                    lookupProject: {
                        heading: 1
                    }
                })),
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
        const [blogs, total] = await Promise.all([
            Blog.find(queryFilter)
                .populate("author", "name")
                .populate("category", "heading")
                .populate("thumbnail")
                .skip(skip)
                .limit(limit)
                .sort({ createdAt: -1 }),

            Blog.countDocuments(queryFilter),
        ]);

        return {
            status: "success",
            data: blogs,
            totalCount: total,
            page,
            totalPages: Math.ceil(total / limit),
        };
    }

    // Update blog by ID
    async updateBlog(options: {
        blogId: MongoObjectId,
        adminUserId: MongoObjectId,
        payload: {
            title: any,
            content: any,
            tags: any,
            author: any,
            category: any,
            video_url: any
            thumbnail: any
        }
    }) {
        // const user = req.user
        // const { id } = req.params;
        // const { title, content, tags, category, video_url } = req.body;
        // const thumbnail = validateObjectId(req.body?.thumbnail);

        const { adminUserId, payload, blogId } = options
        const { title, content, tags, category, video_url } = payload ?? {}
        const thumbnail = validateObjectId(payload.thumbnail);
        const updatedBlog = await withMongoTransaction(async (session) => {

            const updatedBlog = await Blog.updateWithFileSync({
                id: blogId,
                updatePayload: {
                    title,
                    thumbnail,
                    content,
                    tags,
                    category,
                    video_url
                },
                uploadedBy: adminUserId,
                session
            })
            if (!updatedBlog) {
                throw new ApiError(404, "Blog not found");
            }
            return updatedBlog;
        });
        return updatedBlog;
        // return res.sendApiResponse({
        //     data: { blog: updatedBlog },
        //     raw: true
        // });
    }

    // Delete blog by ID
    async deleteBlog(options: { adminUserId: MongoObjectId, blogId: MongoObjectId }) {
        // const user = req.user;
        // const { id } = req.params;

        const { adminUserId, blogId } = options ?? {}
        await withMongoTransaction(async (session) => {
            const existingBlog = await Blog.findById(blogId)
                .select("_id")
                .session(session);
            if (!existingBlog) {
                throw new ApiError(404, "Blog not found");
            }
            await Blog.deleteWithFileSync({
                id: blogId,
                session,
                uploadedBy: adminUserId
            })

        });

        // return res.sendApiResponse({
        //     message: "Blog deleted successfully."
        // });
    }
    // Get single blog by ID
    async getBlogById(options: { blogId: MongoObjectId }) {
        // const { id } = req.params;
        const { blogId } = options ?? {}
        const blog = await Blog.findById(blogId)
            .populate("author", "name email")
            .populate("category", "heading")
            .populate("thumbnail");


        if (!blog) {
            throw new ApiError(404, "Blog not found")
        }

        return blog
        // return res.sendApiResponse({
        //     data: { blog },
        //     raw: true
        // })

    }
}

export const blogService = new BlogService();
