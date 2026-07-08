import { Request, Response } from "express";
import { roomControllerService } from "../services/room.controller.service";
import { validateObjectId } from "../../../../utils/mongo.helper";
import { CreateRoomDto, GetRoomFilterDto } from "../../dto/room.dto";
import { formatCursorPaginationResponse } from "../../../../helper/pagination.utils";
import { ApiError } from "../../../../helper/error-handler/ApiError";

class RoomControllerClass {
  async getAllRooms(req: Request, res: Response) {
    const { _id } = req.user;
    const pageAttribute = req.pagination;
    const { role, queryType, fromDate, toDate } = req.validated
      ?.query as GetRoomFilterDto;

    const queryFilter = {
      role,
      queryType,
      toDate,
      fromDate,
    };
    const { rooms, hasMore, incomingCursor, totalRooms, notification } =
      await roomControllerService.getAllRooms({
        userId: _id,
        queryFilter,
        limit: pageAttribute.limit,
        nextCursor: pageAttribute.nextCursor,
        includeTotal: true,
      });

    const finalResult = formatCursorPaginationResponse({
      result: rooms,
      hasMore,
      pageAttribute,
      incomingCursor,
      totalCount: totalRooms,
      meta: { notification },
    });

    // await new Promise(res => setTimeout(res, 5000))
    return res.sendApiResponse({
      data: finalResult,
      raw: true,
    });
  }

  async createRoom(req: Request, res: Response) {
    const body = req.validated?.body as CreateRoomDto;
    const { machineryId, queryDetails, sellerId } = body;

    const currentUserId = req.user._id;

    if (currentUserId.equals(sellerId)) {
      throw new ApiError(400, "You cannot message yourself");
    }

    const result = await roomControllerService.createRoom({
      machineryId,
      queryDetails,
      senderRole: "buyer",
      receiverRole: "seller",
      senderUserId: currentUserId,
    });
    const { roomId, roomUniqueId, partnerUserId, message } = result || {};
    if (roomUniqueId && roomId && partnerUserId) {
      process.nextTick(
        async () =>
          await roomControllerService.sendSocketEventForRoomUpdate({
            roomId,
            partnerUserId,
            myUserId: currentUserId,
            messagePayload: message,
          }),
      );
    }
    return res.sendApiResponse({
      data: result,
    });
  }

  async getMessagesByRoomId(req: Request, res: Response) {
    const currentUserId = req.user?._id;
    const roomId = validateObjectId(req.params.roomId);

    const pageAttribute = req.pagination;

    const { hasMore, messages, incomingCursor, roomDetails } =
      await roomControllerService.getMessagesByRoomId({
        currentUserId,
        roomId,
        limit: pageAttribute.limit,
        nextCursor: pageAttribute.nextCursor,
      });
    const result = formatCursorPaginationResponse({
      result: messages.reverse(),
      hasMore,
      pageAttribute,
      incomingCursor,
      meta: { roomDetails },
    });

    return res.sendApiResponse({
      data: result,
      raw: true,
    });
  }
}

const roomController = new RoomControllerClass();

export { roomController };
