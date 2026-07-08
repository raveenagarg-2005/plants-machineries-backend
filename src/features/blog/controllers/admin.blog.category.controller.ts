import { validateObjectId } from "../../../utils/mongo.helper";
import { Request, Response } from "express";
import { blogCategoryService } from "../services/blog.category.service";

class AdminBlogCategoryController {
    // Create new blog category
    async createBlogCategory(req: Request, res: Response) {
        const userId = req.user._id
        const { heading, sub_heading, thumbnail } = req.body;

        const data = await blogCategoryService.createBlogCategory({
            adminUserId: userId,
            payload: {
                heading,
                sub_heading,
                thumbnail
            }
        })

        return res.sendApiResponse({
            statusCode: 201,
            data: { category: data },
            message: "Category created successfully."
        });
    }
    // Get blog categories with optional filtering
    async getBlogCategories(req: Request, res: Response) {

        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 10;
        const { heading } = req.query;

        const data = await blogCategoryService.getBlogCategories({
            limit,
            page,
            query: {
                heading
            },
            requestOrigin: req.sessionOptions.requestOrigin

        })

        return res.sendApiResponse({
            data,
            raw: true
        })


    }

    // Update blog category
    async updateBlogCategory(req: Request, res: Response) {

        const user = req.user;
        const blogCategoryId = validateObjectId(req.params.id);
        const { heading, sub_heading, thumbnail } = req.body;
        const updatedBlogCategory = await blogCategoryService.updateBlogCategory({
            adminUserId: user._id,
            blogCategoryId,
            payload: {
                heading,
                sub_heading,
                thumbnail: thumbnail
            }

        })

        return res.sendApiResponse({
            data: { category: updatedBlogCategory },
            raw: true
        });
    }

    // Delete blog category
    async deleteBlogCategory(req: Request, res: Response) {

        const user = req.user;
        const blogCategoryId = validateObjectId(req.params.id);
        await blogCategoryService.deleteBlogCategory({
            adminUserId: user._id,
            blogCategoryId,


        })
        return res.sendApiResponse({
            message: "Blog Category deleted successfully."
        });
    }
}

export const adminBlogCategoryController = new AdminBlogCategoryController();
