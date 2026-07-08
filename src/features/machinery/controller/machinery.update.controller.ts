import { Request, Response } from "express";
import { machineryUpdateService } from "../services/machinery.update.service";
import { validateObjectId } from "../../../utils/mongo.helper";
import { MachineryUpdateDto, MachineryUpdateReviewDto, MachineryUpdateStatusQueryDto } from "../dto/machinery.update.dto";



class MachineryUpdateControllerClass {
    //seller
    async postMachineryUpdate(req: Request, res: Response) {

        const machineryId = validateObjectId(req.params.machineryId)
        const { _id } = req.user
        const payload = req.validated?.body as MachineryUpdateDto

        await machineryUpdateService.postMachineryUpdate({
            machineryId,
            userId: _id,
            payload
        })

        return res.sendApiResponse({
            message: "Machinery update request processed successfully."
        })
    }

    async getMachineryUpdateForPrefillContext(req: Request, res: Response) {
        const { _id } = req.user
        console.log(req.params)
        const machineryId = validateObjectId(req.params.machineryId)

        const data = await machineryUpdateService.getMachineryUpdateForPrefillContext({
            machineryId,
            userId: _id,
        })

        return res.sendApiResponse({
            data,
            message: "Machinery form prefill fetched successfully."
        })
    }

    //common
    async getAllPendingUpdatesByMachineryId(req: Request, res: Response) {
        const userId = req.user._id;
        const query = req.validated?.query as MachineryUpdateStatusQueryDto
        const pageAttribute = req.pagination
        const machineryId = validateObjectId(req.params.machineryId)
        const { data, meta } = await machineryUpdateService
            .getMachineryUpdateRequests({
                userId,
                machineryId,
                pageAttribute,
                queryFilter: query,
                queryOptions: req.queryOptions
            })

        // const result = formatPaginationResponse(data, totalCount, pageAttribute, { machineryDetails })
        return res.sendApiResponse({
            message: "Machinery Update request fetched successfully.",
            data: {
                result: data?.data,
                pagination: data?.pagination
            },
            meta,
            raw: true
        })
    }

    async getMachineryUpdateRequests(req: Request, res: Response) {
        const userId = req.user._id;
        const query = req.validated?.query as MachineryUpdateStatusQueryDto
        const pageAttribute = req.pagination
        const { data, meta } = await machineryUpdateService
            .getMachineryUpdateRequests({
                userId,
                pageAttribute,
                queryFilter: query,
                queryOptions: req.queryOptions
            })

        // const result = formatPaginationResponse(data, totalCount, pageAttribute)
        return res.sendApiResponse({
            message: "update fetched successfully.",
            data: data,
            meta,
            raw: true
        })
    }



    //admin
    async verifyMachineryUpdateById(req: Request, res: Response) {

        const body = req.validated?.body as MachineryUpdateReviewDto

        const adminUserId = req.user._id
        const updateId = validateObjectId(req.params.updateId)
        // throw new ApiError(400, "h")
        await machineryUpdateService.verifyMachineryUpdateById({ updateId, adminUserId, payload: body })

        return res.sendApiResponse({
            message: "Status updated successfully."
        })
    }
}


const machineryUpdateController = new MachineryUpdateControllerClass();

export { machineryUpdateController };
