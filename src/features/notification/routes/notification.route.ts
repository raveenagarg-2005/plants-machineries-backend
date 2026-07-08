import { Router } from "express";
import { notificationController } from "../controllers/notification.controller";
const router = Router();


router.post(
    "/send",
    notificationController.sendNotification
);

router.post(
    "/send-static",
    notificationController.sendStaticNotification
);


router.post(
    "/mark-as-read",
    notificationController.markNotificationAsRead
);

router.post(
    "/delete",
    notificationController.deleteNotification
);

router.get("/", notificationController.getNotifications);

export default router;
