

import { validateObjectId } from "../../../utils/mongo.helper";
import { Request, Response } from "express";
import { blogService } from "../services/blog.service";
class AdminBlogController {
    // Create a new blog
    async createBlog(req: Request, res: Response) {
        const result = await blogService.createBlog({
            adminUserId: req.user._id,
            payload: req.body,
        })

        return res.sendApiResponse({
            data: { blog: result },
            raw: true
        });
    }

    async getBlogs(req: Request, res: Response) {

        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 10;
        const { title, category } = req.query;

        const result = await blogService.getBlogs({
            limit,
            page,
            query: {
                category,
                title
            },
            requestOrigin: req.sessionOptions.requestOrigin
        })

        res.status(200).json(result);

    }

    // Update blog by ID
    async updateBlog(req: Request, res: Response) {

        const blogId = validateObjectId(req.params.id);
        const result = await blogService.updateBlog({
            adminUserId: req.user._id,
            payload: req.body,
            blogId
        })

        return res.sendApiResponse({
            data: { blog: result },
            raw: true
        });
    }

    // Delete blog by ID
    async deleteBlog(req: Request, res: Response) {

        const blogId = validateObjectId(req.params.id);
        await blogService.deleteBlog({
            adminUserId: req.user._id,
            blogId
        })

        return res.sendApiResponse({
            message: "Blog deleted successfully."
        });
    }
    // Get single blog by ID
    async getBlogById(req: Request, res: Response) {

        const blogId = validateObjectId(req.params.id);
        const blog = await blogService.getBlogById({
            blogId
        })

        if (req.sessionOptions.requestOrigin === "admin") {
            return res.sendApiResponse({
                data: blog
            })
        }
        return res.sendApiResponse({
            data: { blog },
            raw: true
        })

    }
}

export const adminBlogController = new AdminBlogController();
