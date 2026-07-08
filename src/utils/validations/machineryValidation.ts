import Joi from "joi";
import { machineryObj } from "./validations-objects/objectsFile";

export const machineryValidationSchema = Joi.object(machineryObj);

export const validateMachinery = (data: any) => {
  return machineryValidationSchema.validate(data, { abortEarly: false });
};
