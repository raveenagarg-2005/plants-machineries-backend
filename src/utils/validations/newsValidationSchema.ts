import Joi from "joi";
import { validateNewsObj } from "./validations-objects/objectsFile";

export const newsValidationSchema = Joi.object(validateNewsObj);

export const validateNews = (data: any) => {
  return newsValidationSchema.validate(data, { abortEarly: false });
};
