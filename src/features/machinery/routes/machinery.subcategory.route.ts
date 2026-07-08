import { Router } from "express";
import { machinerySubCategoryController } from "../controller/machinery.subcategory.controller";
import { validateRequest } from "@/middlewares/validate";
import { subCategoryValidationSchema } from "@/utils/validations/subCategoryValidationSchema";


const router = Router();

router.post(
    "/",
    validateRequest(subCategoryValidationSchema),
    machinerySubCategoryController.createSubCategory
);
router.get(
    "/",
    machinerySubCategoryController.getSubCategories
);
router.get(
    "/:id",
    machinerySubCategoryController.getSubCategoryById
);
router.put(
    "/:subCategoryId",
    machinerySubCategoryController.updateSubCategory
);
router.delete(
    "/:subCategoryId",
    machinerySubCategoryController.deleteSubCategory
);

export default router;
