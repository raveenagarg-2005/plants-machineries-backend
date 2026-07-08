import { Request, Response } from "express";
import { planService } from "../services/plan.service";
import { validateObjectId } from "../../../utils/mongo.helper";




class planControllerClass {
    async getAllPlans(req: Request, res: Response) {

        const userId = req.user?._id
        const data = await planService.getAllPlans({ userId })
        return res.sendApiResponse({
            data: { plans: data },
            raw: true,
        })
    }

    async getAllPlansForAdmin(_req: Request, res: Response) {
        const data = await planService.getAllPlansForAdmin()

        return res.sendApiResponse({
            data,
        })
    }
    async getPlansById(req: Request, res: Response) {

        const planId = validateObjectId(req.params.planId)
        const planDetails = await planService.getPlansById({ planId })
        if (req.sessionOptions.requestOrigin === "admin") {
            return res.sendApiResponse({
                data: planDetails,
            })
        }
        return res.sendApiResponse({
            data: { planDetails: planDetails },
            raw: true,
        })
    }


}


const planController = new planControllerClass();

export { planController };
