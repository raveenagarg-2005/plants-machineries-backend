import Joi from "joi";

// Custom Joi extension for MongoDB ObjectId
const objectId = Joi.string().pattern(
  /^[0-9a-fA-F]{24}$/,
  "valid MongoDB ObjectId"
);

// SubCategory Validation Schema
export const subCategoryValidationSchema = Joi.object({
  categoryId: Joi.string().required().messages({
    "string.empty": "Category is required",
  }),
  name: Joi.string().min(3).max(100).required().messages({
    "string.empty": "Subcategory name is required",
    "string.min": "Subcategory name should have at least 3 characters",
    "string.max": "Subcategory name should not exceed 100 characters",
  }),
  description: Joi.string().allow("").max(500).messages({
    "string.max": "Description should not exceed 500 characters",
  }),
  image: objectId.required().messages({
    "any.required": "Image is required",
    "string.pattern.base": "Image must be a valid MongoDB ObjectId",
  }),
});

// Validation functions
export const validateSubCategory = (data: any) => {
  return subCategoryValidationSchema.validate(data, { abortEarly: false });
};
