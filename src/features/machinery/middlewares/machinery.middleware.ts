import { Machinery } from "@/features/machinery/models/machinery/machinery.model";
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from "@/helper/error-handler/ApiError";
import { NextFunction, Request, Response } from "express";



export const validateMachineryAccess = (
    getId?: (req: Request) => any | undefined
) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const userId = req.user?._id;

        if (!userId) {
            throw new UnauthorizedError("Unauthorized access.");
        }

        const machineryId =
            getId?.(req) ??
            req.params.id ??
            req.params.machineryId;

        if (!machineryId) {
            throw new BadRequestError("Machinery ID is required.");
        }

        const machinery = await Machinery.findOne({
            _id: machineryId,
            seller: userId,
        }).select("status");

        if (!machinery) {
            throw new NotFoundError(
                "No machinery listing found. Unable to process your request."
            );
        }

        if (machinery.status === "deleted") {
            throw new ForbiddenError(
                "This machinery listing has been deleted and is no longer available for any operations."
            );
        }

        if (machinery.status === "suspended") {
            throw new ForbiddenError(
                "Your machinery listing has been suspended and is no longer available for any operations."
            );
        }

        next();
    };
};
