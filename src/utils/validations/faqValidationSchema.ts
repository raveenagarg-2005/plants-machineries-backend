import Joi from "joi";
import { faqObj } from "./validations-objects/objectsFile";

export const faqValidationSchema = Joi.object(faqObj);
