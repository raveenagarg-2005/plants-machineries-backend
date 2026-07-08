import { Request, Response } from "express";
import { validateObjectId } from "../../../utils/mongo.helper";
import { wishlistService } from "../services/wishlist.service";

class WishlistController {
  async addToWishList(req: Request, res: Response) {
    const machineryId = validateObjectId(req.body.machineryId);
    const userId = req?.user?._id;

    const { message } = await wishlistService.addToWishList({
      userId,
      machineryId,
    });
    return res.sendApiResponse({
      message,
    });
  }
  async removeFromWishList(req: Request, res: Response) {
    const machineryId = validateObjectId(req.params.machineryId);
    const userId = req?.user?._id;
    const { message } = await wishlistService.removeFromWishList({
      userId,
      machineryId,
    });

    return res.sendApiResponse({
      message,
    });
  }
  async getWishList(req: Request, res: Response) {
    const userId = req?.user?._id;
    const wishlist = await wishlistService.getWishList({ userId });

    return res.sendApiResponse({
      data: wishlist,
    });
  }
}

const wishlistController = new WishlistController();

export { wishlistController };
