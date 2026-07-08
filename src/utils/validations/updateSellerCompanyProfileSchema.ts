
import Joi from "joi";

export enum SellerCompanyUpdateType {
    FACTORY = "factory",
    TRADING = "trading",
    CERTIFICATIONS = "certifications",
    QUALITY_CONTROL = "quality_control",
}
export type SellerCompanyUpdateTypeValue = `${SellerCompanyUpdateType}`;

const factoryDetailsSchema = Joi.object({
    location: Joi.string().trim().required(),
    size: Joi.string().required(),
    qcStaffCount: Joi.number().min(0).required(),
    rndStaffCount: Joi.number().min(0).required(),
    productionLines: Joi.number().min(0).required(),
    annualCapacity: Joi.number().min(0).required(),
    leadTimeDays: Joi.number().min(0).required(),
});

const tradingDetailsSchema = Joi.object({
    totalAnnualRevenue: Joi.string().trim().required(),
    exportPercentage: Joi.number().min(0).max(100).required(),
    nearestPort: Joi.string().trim().required(),
    overseasOfficeLocation: Joi.string().trim().optional(),
});


const objectIdSchema = Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
        "string.pattern.base": "Invalid ObjectId format",
    });
export const certificationSchema = Joi.object({
    title: Joi.string().trim().required(),
    authority: Joi.string().trim().required(),
    description: Joi.string().trim().required(),

    documentUrl: objectIdSchema
        .required()
        .messages({
            "any.required": "Certification document is required and must be valid mongo id",
        }),
    issuedDate: Joi.date()
        .iso()
        .max('now')
        .required(),

    expiryDate: Joi.date()
        .iso()
        .greater(Joi.ref('issuedDate'))
        .required()
});

const certificationsSchema = Joi.array().items(certificationSchema).min(1);


const qualityControlSchema = Joi.object({
    qualityControlProcessDescription: Joi.string().trim().required(),
});


export const updateSellerCompanyProfileSchema = Joi.object({
    type: Joi.string()
        .valid(...Object.values(SellerCompanyUpdateType))
        .required(),

    payload: Joi.when("type", {
        switch: [
            {
                is: SellerCompanyUpdateType.FACTORY,
                then: factoryDetailsSchema.required()
            },
            {
                is: SellerCompanyUpdateType.TRADING,
                then: tradingDetailsSchema.required(),
            },
            {
                is: SellerCompanyUpdateType.CERTIFICATIONS,
                then: certificationsSchema.required()
            },
            {
                is: SellerCompanyUpdateType.QUALITY_CONTROL,
                then: qualityControlSchema.required()
            },
        ],
        otherwise: Joi.forbidden(),
    }).required(),
});
