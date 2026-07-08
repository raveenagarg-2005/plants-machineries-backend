import { Router } from "express";
import { newsController } from "../controllers/news.controller";
const router = Router();

router.get("/homepage/content", newsController.getHomepageNews);
router.get("/", newsController.getAll);
router.get("/:heading", newsController.getByHeading);

export default router;