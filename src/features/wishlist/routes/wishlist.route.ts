import { Router } from "express";
import { authMiddleware } from "../../../middlewares/auth.middleware";
import { wishlistController } from "../controllers/wishlist.controller";

const router = Router();

router.post("/add", authMiddleware, wishlistController.addToWishList);
router.delete(
  "/remove/:machineryId",
  authMiddleware,
  wishlistController.removeFromWishList,
);
router.get("/list", authMiddleware, wishlistController.getWishList);
export default router;
