import { Request, Response } from "express";
import { identityService } from "../services/user.identity.service";
import { validateObjectId } from "@/utils/mongo.helper";

class IdentityController {

    async submitIdentityForm(req: Request, res: Response) {
        const userId = req.user._id;
        const { country,
            documentType,
            unique_id_no,
            documentFrontUrl,
            documentBackUrl,
            selfie
        } = req.body ?? {};

        const result = await identityService.submitIdentityForm({
            userId,
            payload: {
                country,
                documentType,
                unique_id_no,
                documentFrontUrl: validateObjectId(documentFrontUrl),
                documentBackUrl: validateObjectId(documentBackUrl),
                selfieImage: validateObjectId(selfie),
                metadata: {
                    ip: req.ip,
                    device: req.headers["user-agent"] || "unknown",
                }
            },
        });

        return res.sendApiResponse({
            statusCode: result.statusCode,
            data: result.data,
            message: result.message
        });
    }
    // GET /api/identity-verification
    async getMyIdentityForm(req: Request, res: Response) {
        const userId = req.user._id;

        const result = await identityService.getMyIdentityForm({
            userId
        })
        return res.sendApiResponse({
            data: result,
            raw: true,
        });
    }

    async verifyIdentifyForm(req: Request, res: Response) {
        const { status, rejectReason } = req.body;
        const verificationId = validateObjectId(req.params.verificationId, true, "Invalid Verification ID")

        // throw new BadRequestError("testing")

        await identityService.verifyIdentifyForm({
            payload: {
                status,
                rejectReason
            },
            verificationId
        })

        return res.sendApiResponse({
            message: `Verification Status updated to ${status} successfully`
        })


    }
}

export const identityController = new IdentityController();
