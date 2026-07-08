import Joi from "joi";
import { validateBecomeSellerObj } from "./validations-objects/objectsFile";

export const becomeSellerValidationSchema = Joi.object(validateBecomeSellerObj);

export const validateBecomeSeller = (data: any) => {
  return becomeSellerValidationSchema.validate(data, { abortEarly: false });
};
