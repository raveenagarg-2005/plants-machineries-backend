import { Router } from "express";
import { validateZodInputDto } from "../../../../middlewares/validateInputDto";
import { createRoomSchema, GetRoomFilterSchema } from "../../dto/room.dto";
import { roomController } from "../controllers/room.controller";
const router = Router();

router.get("/", validateZodInputDto({ query: GetRoomFilterSchema }), roomController.getAllRooms);
router.post(
  "/",
  validateZodInputDto({ body: createRoomSchema }),
  roomController.createRoom,
);

router.get("/:roomId/messages", roomController.getMessagesByRoomId);

export default router;
