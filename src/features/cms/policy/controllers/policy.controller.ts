import { Request, Response } from "express";
import { policyService } from "../services/policy.service";
import { validateObjectId } from "@/utils/mongo.helper";
class PolicyController {

    async create(req: Request, res: Response) {

        await policyService.create({
            payload: req.body
        })

        res.sendApiResponse({
            message: "Privacy policy created successfully",
        })


    }

    async getAll(req: Request, res: Response) {
        const policies = await policyService.getAll()
        res.status(200).json(policies);

    }

    async getById(req: Request, res: Response) {
        const type = req.query.type;
        const policy = await policyService.getById({
            type
        })
        return res.sendApiResponse({
            data: policy.data,
            message: policy?.message
        })
    }

    async update(req: Request, res: Response) {
        const policyId = validateObjectId(req.params.id);
        const payload = req.body;
        await policyService.update({
            payload,
            policyId
        })

        return res.sendApiResponse({
            message: "Policy updated successfully."
        })

    }

    async delete(req: Request, res: Response) {
        const policyId = validateObjectId(req.params.id);

        await policyService.delete({
            policyId
        })
        return res.sendApiResponse({
            message: "Policy deleted successfully."
        })

    }





    async getByType(req: Request, res: Response) {
        const { type } = req.params;


        const policy = await policyService.getByType({
            type
        })


        res.status(200).json(policy);

    }

    async getAllActive(req: Request, res: Response) {
        const policies = await policyService.getAllActive()

        res.status(200).json(policies);

    }
}

export const policyController = new PolicyController();
