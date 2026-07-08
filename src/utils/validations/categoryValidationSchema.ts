import Joi from "joi";

// Custom Joi extension for MongoDB ObjectId
const objectId = Joi.string().pattern(
  /^[0-9a-fA-F]{24}$/,
  "valid MongoDB ObjectId"
);

// Category Validation Schema
export const categoryValidationSchema = Joi.object({
  name: Joi.string().min(3).max(100).required().messages({
    "string.empty": "Category name is required",
    "string.min": "Category name should have at least 3 characters",
    "string.max": "Category name should not exceed 100 characters",
  }),
  description: Joi.string().allow("").max(500).messages({
    "string.max": "Description should not exceed 500 characters",
  }),
  image: objectId.required().messages({
    "any.required": "Image is required",
    "string.pattern.base": "Image must be a valid MongoDB ObjectId",
  }),
  subCategoryId: Joi.array().items(objectId).messages({
    "string.pattern.name":
      "Each subCategoryId must be a valid MongoDB ObjectId",
  }),
});

export const validateCategory = (data: any) => {
  return categoryValidationSchema.validate(data, { abortEarly: false });
};
