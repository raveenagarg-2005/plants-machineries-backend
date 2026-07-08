import { ApiError } from "../../../helper/error-handler/ApiError";
import { publicBlogService } from "../services/public.blog.service";
import { Request, Response } from "express";
import { validateObjectId } from "../../../utils/mongo.helper";

class PublicBlogController {
    async getBlogList(req: Request, res: Response) {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const { title, category, tags } = req.query;

        const result = await publicBlogService.getBlogList({
            limit,
            page,
            query: {
                category,
                tags,
                title
            }
        })

        res.status(200).json(result);

    }

    // Get blog categories with optional filtering
    async getBlogCategories(req: Request, res: Response) {

        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 10;
        const result = await publicBlogService.getBlogCategories({
            limit,
            page,
        })

        res.status(200).json(result);

    }

    // Get all blogs for a specific category
    async getBlogsByCategory(req: Request, res: Response) {

        const { heading } = req.params;
        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 10;

        const result = await publicBlogService.getBlogsByCategory({
            heading,
            limit,
            page
        })

        res.status(200).json(result);

    }

    // Get blog by heading (title)
    async getBlogByHeading(req: Request, res: Response) {
        const { heading } = req.params;
        const result = await publicBlogService.getBlogByHeading({
            heading
        })

        res.status(200).json({ success: true, blog: result });

    }

    // Search blogs by tag(s)
    async searchBlogsByTags(req: Request, res: Response) {
        const { tags } = req.query; // Expects comma-separated string or array

        const result = await publicBlogService.searchBlogsByTags({
            tags
        })

        res.status(200).json({ success: true, data: result });

    }

    async toggleBlogLike(req: Request, res: Response) {

        const blogId = validateObjectId(req.params.id);
        const userId = req.query?.user;
        const ipAddress =
            req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
            req.socket.remoteAddress;

        if (!ipAddress) {
            throw new ApiError(400, "Missing identity")
        }

        const result = await publicBlogService.toggleBlogLike({
            blogId,
            ipAddress,
            userId
        })

        res.status(200).json(result);

    }
}

export const publicBlogController = new PublicBlogController();
