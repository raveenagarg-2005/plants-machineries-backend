import Joi from "joi";
import { contactUsObj } from "./validations-objects/objectsFile";

export const contactUsSchema = Joi.object(contactUsObj);

export const validateBid = (data: any) => {
  return contactUsSchema.validate(data, { abortEarly: false });
};
