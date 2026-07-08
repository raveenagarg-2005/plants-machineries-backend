import { Router } from "express";
import { newsController } from "../controllers/news.controller";
import { newsCategoryController } from "../controllers/news.category.controller";
import { validateRequest } from "@/middlewares/validate";
import { newsValidationSchema } from "@/utils/validations/newsValidationSchema";
import { newsTagController } from "../controllers/news.tag.controller";
const router = Router();

// ------------------- News -------------------

router.post(
    "/create",
    validateRequest(newsValidationSchema),
    newsController.createNews
);

router.get("/list", newsController.getAll);

router.get("/detail/:id", newsController.getById);

router.put(
    "/update/:id",
    validateRequest(newsValidationSchema),
    newsController.update
);

router.delete("/delete/:id", newsController.delete);

// ------------------- News Categories -------------------

router.post(
    "/category",
    newsCategoryController.createNewsCategory
);

router.get(
    "/category-list",
    newsCategoryController.getAllNewsCategories
);

router.get(
    "/category/:id",
    newsCategoryController.getNewsCategoryById
);

router.delete(
    "/category/:id",
    newsCategoryController.deleteNewsCategory
);

// ------------------- News Tags -------------------

router.post("/tag", newsTagController.create);

router.get("/tag", newsTagController.getAll);

router.delete("/tag/:id", newsTagController.delete);

export default router;