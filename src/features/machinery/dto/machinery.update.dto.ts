import { z } from "zod";
import { MACHINERY_UPDATE_MODEL_ENUMS } from "../models/machinery-update/machinery.update.model.enum";
import { validateObjectId } from "../../../utils/mongo.helper";

const UpdatableFields = ["price", "thumbnail", "images", "videos"] as const;

export const objectIdSchema = z.string().transform((val, ctx) => {
    const result = validateObjectId(val, false);

    if (!result) {
        ctx.addIssue({
            code: "custom",
            message: "Invalid MongoDB ObjectId",
        });
        return z.NEVER;
    }

    return result; // return converted ObjectId
});
export const machineryUpdateSchema = z
    .object({
        price: z.number().min(0, "Price cannot be negative").optional(),

        thumbnail: objectIdSchema
            .nullable()
            .optional(),


        images: z.array(objectIdSchema).optional(),


        videos: z.array(z.string().url("Invalid video URL")).optional(),

        changedFields: z
            .array(z.enum(MACHINERY_UPDATE_MODEL_ENUMS.CHANGE_FIELDS))
            .min(1, "changedFields must contain at least one field"),
    })
    .superRefine((data, ctx) => {
        const providedFields = UpdatableFields.filter((field) => {
            const value = data[field as keyof typeof data];
            return Array.isArray(value) ? value.length > 0 : value !== undefined;
        });

        // 🔴 No actual data sent
        if (providedFields.length === 0) {
            ctx.addIssue({
                code: "custom",
                message:
                    "At least one field (price, thumbnail, images, or videos) must be provided",
            });
            return;
        }

        // 🔴 changedFields missing provided fields
        for (const field of providedFields) {
            if (!data.changedFields.includes(field as any)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changedFields"],
                    message: `"${field}" was provided but missing in changedFields`,
                });
            }
        }

        // 🔴 changedFields contains fields without data
        for (const field of data.changedFields) {
            const value = data[field as keyof typeof data];
            if (
                value === undefined ||
                (Array.isArray(value) && value.length === 0)
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changedFields"],
                    message: `"${field}" is listed in changedFields but no data was provided`,
                });
            }
        }
    });

export type MachineryUpdateDto = z.infer<typeof machineryUpdateSchema>;


export const machineryUpdateReviewSchema = z
    .object({
        verificationStatus: z.enum(
            Object.values(MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS)
        ),

        rejectedFields: z
            .array(z.enum(MACHINERY_UPDATE_MODEL_ENUMS.REJECTED_FIELDS))
            .optional(),

        rejectedReason: z.string().trim().min(3).optional(),

    })
    .superRefine((data, ctx) => {
        if (data.verificationStatus === "rejected") {
            if (!data.rejectedReason) {
                ctx.addIssue({
                    code: "custom",
                    path: ["rejectedReason"],
                    message: "rejectedReason is required when update is rejected",
                });
            }

            if (!data.rejectedFields || data.rejectedFields.length === 0) {
                ctx.addIssue({
                    code: "custom",
                    path: ["rejectedFields"],
                    message: "rejectedFields are required when update is rejected",
                });
            }

            // if (!data.rejectedAt) {
            //     ctx.addIssue({
            //         code: "custom",
            //         path: ["rejectedAt"],
            //         message: "rejectedAt is required when update is rejected",
            //     });
            // }
        }

        // if (data.verificationStatus === "approved") {
        //     ctx.addIssue({
        //         code: "custom",
        //         path: ["verifiedAt"],
        //         message: "verifiedAt is required when update is approved",
        //     });
        // }
    });

export type MachineryUpdateReviewDto = z.infer<
    typeof machineryUpdateReviewSchema
>;


export const machineryUpdateStatusQuerySchema = z.object({
    status: z.preprocess(
        (val) => (val === "" ? undefined : val),
        z.enum([
            "all",
            MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS.PENDING,
            MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS.APPROVED,
            MACHINERY_UPDATE_MODEL_ENUMS.VERIFICATION_STATUS.REJECTED,
        ])
            .optional()
            .default("all")
    ),

    sortField: z.preprocess(
        (val) => (val === "" ? undefined : val),
        z.enum(["applicationSubmittedAt"])
            .optional()
            .default("applicationSubmittedAt")
    ),
    machineryId: z.preprocess(
        (val) => (val === "" ? undefined : val),
        z.string().optional()
    ),
});
export type MachineryUpdateStatusQueryDto = z.infer<
    typeof machineryUpdateStatusQuerySchema
>;
