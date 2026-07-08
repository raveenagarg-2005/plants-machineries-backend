// sellByInquiryRequestObj
import Joi from "joi";
import { sellByInquiryRequestObj } from "./validations-objects/objectsFile";

export const sellByInquirySchema = Joi.object(sellByInquiryRequestObj);

export const validateSellByInquirySchema = (data: any) => {
  return sellByInquirySchema.validate(data, { abortEarly: false });
};
