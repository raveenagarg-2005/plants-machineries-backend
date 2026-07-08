import { Router } from "express";
import { machineryCategoryController } from "../controller/machinery.category.controller";

const router = Router();

router.post("/", machineryCategoryController.createCategory);
router.get("/", machineryCategoryController.getCategories);
router.put("/:id", machineryCategoryController.updateCategory);
router.delete("/:id", machineryCategoryController.deleteCategory);

router.get("/:id", machineryCategoryController.getCategoryById);
export default router;
