// validations/privacyPolicySchema.ts
import Joi from "joi";
import { validatePrivacyPolicyObj } from "./validations-objects/objectsFile";

export const privacyPolicySchema = Joi.object(validatePrivacyPolicyObj);

export const validatePrivacyPolicySchema = (data: any) => {
  return privacyPolicySchema.validate(data, { abortEarly: false });
};
