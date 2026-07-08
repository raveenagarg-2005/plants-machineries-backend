import express from "express";
import { adminBlogController } from "../controllers/admin.blog.controller";
import { authMiddleware, adminOnly } from "../../../middlewares/auth.middleware";
const router = express.Router();

/**
 * @swagger
 * /admin/blog:
 *   post:
 *     summary: Create a new blog
 *     tags: [Admin/Blog]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Blog'
 *     responses:
 *       201:
 *         description: Blog created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Blog'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post("/", authMiddleware, adminOnly, adminBlogController.createBlog);

/**
 * @swagger
 * /admin/blog:
 *   get:
 *     summary: Get all blogs
 *     tags: [Admin/Blog]
 *     security:
 *       - bearerAuth: []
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
 *         description: List of blogs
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
router.get("/", authMiddleware, adminOnly, adminBlogController.getBlogs);

/**
 * @swagger
 * /admin/blog/{id}:
 *   get:
 *     summary: Get a blog by ID
 *     tags: [Admin/Blog]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: Blog data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Blog'
 *       404:
 *         description: Blog not found
 */
router.get("/:id", authMiddleware, adminOnly, adminBlogController.getBlogById);

/**
 * @swagger
 * /admin/blog/{id}:
 *   put:
 *     summary: Update a blog by ID
 *     tags: [Admin/Blog]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Blog'
 *     responses:
 *       200:
 *         description: Blog updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Blog not found
 */
router.put("/:id", authMiddleware, adminOnly, adminBlogController.updateBlog);

/**
 * @swagger
 * /admin/blog/{id}:
 *   delete:
 *     summary: Delete a blog by ID
 *     tags: [Admin/Blog]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: Blog deleted successfully
 *       404:
 *         description: Blog not found
 */
router.delete("/:id", authMiddleware, adminOnly, adminBlogController.deleteBlog);

export default router;
