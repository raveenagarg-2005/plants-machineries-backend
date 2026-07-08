import { Router } from "express";
import { userController } from "../controllers/user.controller";
const router = Router();

router.patch(
    "/status-change/:id",
    userController.statusChangeUserByIdAdmin
);
router.put("/:id", userController.updateUserByAdmin);

router.delete(
    "/:id",
    userController.deleteUserByAdmin
);
router.get(
    "/users-list",
    userController.getAllUsers
);

router.get(
    "/user-details/:id",
    userController.getUserById
);

export default router;
