// routes/admin/subscribe.route.ts
import { Router } from "express";

import { newsletterSubscribeController } from "../controllers/newsletter.subscriber.controller";
import { adminOnly } from "@/middlewares/auth.middleware";
const router = Router();

router.post("/", newsletterSubscribeController.create);

// GET /api/admin/subscribe
router.get("/", adminOnly, newsletterSubscribeController.list);
// DELETE /api/admin/subscribe/:id
router.delete("/:id", adminOnly, newsletterSubscribeController.remove);



export default router;
