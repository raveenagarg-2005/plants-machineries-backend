import Joi from "joi";
import { objectId } from "./validations-objects/objectsFile";

export const inquiryValidationSchema = Joi.object({
  clientName: Joi.string().min(2).required().messages({
    "any.required": "Client name is required",
    "string.min": "Client name must be at least 2 characters",
  }),
  clientEmail: Joi.string().email().required().messages({
    "any.required": "Client email is required",
    "string.email": "Invalid email format",
  }),
  clientPhone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .required()
    .messages({
      "any.required": "Client phone is required",
      "string.pattern.base": "Invalid phone number format",
    }),
  country: Joi.string()
    .required()
    .messages({ "any.required": "Country is required" }),
  machinery: objectId.required().messages({
    "string.pattern.base": "Machinery ID must be a valid MongoDB ObjectId",
    "any.required": "Machinery is required",
  }),
  message: Joi.string()
    .max(500)
    .messages({ "string.max": "Message cannot exceed 500 characters" }),
  dealer_company_id: objectId.required().messages({
    "string.pattern.base": "Company ID must be a valid MongoDB ObjectId",
    "any.required": "Company ID is required",
  }),
});

export const validateInquiry = (data: any) => {
  return inquiryValidationSchema.validate(data, { abortEarly: false });
};
