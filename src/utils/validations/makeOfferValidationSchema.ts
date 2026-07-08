import Joi from "joi";
import { validateMakeOfferObj } from "./validations-objects/objectsFile";

export const makeOfferValidationSchema = Joi.object(validateMakeOfferObj);
