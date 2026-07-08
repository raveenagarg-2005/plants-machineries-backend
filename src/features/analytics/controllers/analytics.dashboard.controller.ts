import { dashboardAnayticService } from "../services/analytics.dashboard.service";
import { Request, Response } from "express";
class DashboardAnayticController {


    async getDashboardStatsForUser(req: Request, res: Response) {
        const userId = req.user._id;
        const result = await dashboardAnayticService.getDashboardStatsForUser({
            userId
        })
        return res.sendApiResponse({
            data: result
        })
        //     status: "success",
        //     data: result[0],
        // });

    }



    async getDashboardStatsForAdmin(req: Request, res: Response) {
        const result = await dashboardAnayticService.getDashboardStatsForAdmin()
        return res.sendApiResponse({
            data: result
        })

    }
}

export const dashboardAnayticController = new DashboardAnayticController();
