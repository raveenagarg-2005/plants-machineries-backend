import express from "express";
import { brandsController } from "../controllers/brand.controller";
import { adminOnly } from "@/middlewares/auth.middleware";
const router = express.Router();

router.post("/", brandsController.createBrands);
router.get("/list", brandsController.getBrandsAnalytics);


router.get("/", brandsController.getBrands);
router.get("/:id", brandsController.getBrandById);
router.put("/:id", adminOnly, brandsController.updateBrand);
router.delete("/:id", adminOnly, brandsController.deleteBrand);

export default router;
