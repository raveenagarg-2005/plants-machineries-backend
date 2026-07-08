import { Request, Response } from "express";
import { bootstrapService } from "../services/bootstrap.service";



class BootstrapController {

    getBootstrapData = async (req: Request, res: Response) => {
        const userId = req.user?._id
        const type = (req.query?.type ?? "") as any

        const result = await bootstrapService.getBootstrapData({ userId, type });
        return res.sendApiResponse({
            data: result
        })

    };
}

export const bootstrapController = new BootstrapController();


