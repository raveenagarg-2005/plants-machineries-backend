import express from "express";
import { adminBlogCategoryController } from "../controllers/admin.blog.category.controller";
const router = express.Router();

/**
 * @swagger
 * /admin/blog-category:
 *   post:
 *     summary: Create a new blog category
 *     tags: [Admin/Blog Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/BlogCategory'
 *     responses:
 *       201:
 *         description: Blog category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/BlogCategory'
 *       400:
 *         description: Bad request
 */
router.post("/", adminBlogCategoryController.createBlogCategory);

/**
 * @swagger
 * /admin/blog-category:
 *   get:
 *     summary: Get all blog categories
 *     tags: [Admin/Blog Categories]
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
router.get("/", adminBlogCategoryController.getBlogCategories);

/**
 * @swagger
 * /admin/blog-category/{id}:
 *   put:
 *     summary: Update a blog category by ID
 *     tags: [Admin/Blog Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/BlogCategory'
 *     responses:
 *       200:
 *         description: Blog category updated successfully
 *       404:
 *         description: Blog category not found
 */
router.put("/:id", adminBlogCategoryController.updateBlogCategory);

/**
 * @swagger
 * /admin/blog-category/{id}:
 *   delete:
 *     summary: Delete a blog category by ID
 *     tags: [Admin/Blog Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog category ID
 *     responses:
 *       200:
 *         description: Blog category deleted successfully
 *       404:
 *         description: Blog category not found
 */
router.delete("/:id", adminBlogCategoryController.deleteBlogCategory);

export default router;
