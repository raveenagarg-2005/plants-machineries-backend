import express from "express";
import { publicBlogController } from "../controllers/public.blog.controller";
const router = express.Router();

/**
 * @swagger
 * /common/blog:
 *   get:
 *     summary: Get all blogs
 *     tags: [Common]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of blogs per page
 *     responses:
 *       200:
 *         description: Successfully retrieved list of blogs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Blog'
 */
router.get("/", publicBlogController.getBlogList);

/**
 * @swagger
 * /common/blog/category/{heading}:
 *   get:
 *     summary: Get blogs by category ID
 *     tags: [Common]
 *     parameters:
 *       - in: path
 *         name: heading
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog category heading
 *     responses:
 *       200:
 *         description: List of blogs under the specified category
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Blog'
 */
router.get("/category/:heading", publicBlogController.getBlogsByCategory);

/**
 * @swagger
 * /common/blog/heading/{heading}:
 *   get:
 *     summary: Get blog by heading
 *     tags: [Common]
 *     parameters:
 *       - in: path
 *         name: heading
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog heading/title to search
 *     responses:
 *       200:
 *         description: Blog with matching heading
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Blog'
 *       404:
 *         description: Blog not found
 */
router.get("/heading/:heading", publicBlogController.getBlogByHeading);

/**
 * @swagger
 * /common/blog/search/tags:
 *   get:
 *     summary: Search blogs by tags
 *     tags: [Common]
 *     parameters:
 *       - in: query
 *         name: tags
 *         required: true
 *         schema:
 *           type: string
 *         description: Comma-separated tags to search (e.g. "react,javascript")
 *     responses:
 *       200:
 *         description: Blogs matching tags
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Blog'
 */
router.get("/search/tags", publicBlogController.searchBlogsByTags);

/**
 * @swagger
 * /common/blog/{id}/toggle-like:
 *   post:
 *     summary: Like or unlike a blog
 *     description: Toggle like for a blog post. Works for logged-in and guest users.
 *     tags: [Common]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: Like toggled successfully
 *       400:
 *         description: Missing identifier
 *       404:
 *         description: Blog not found
 */

router.post(
    "/:id/toggle-like",
    publicBlogController.toggleBlogLike
);

/**
 * @swagger
 * /common/blog/blog-category:
 *   get:
 *     summary: Get all blog categories
 *     tags: [Common]
 *     responses:
 *       200:
 *         description: A list of blog categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/BlogCategory'
 */
router.get("/blog-category", publicBlogController.getBlogCategories);

export default router;
