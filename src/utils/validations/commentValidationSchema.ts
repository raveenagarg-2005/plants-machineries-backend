import Joi from "joi";

export const commentValidationSchema = Joi.object({
  text: Joi.string().required().min(1).max(500).messages({
    "any.required": "Comment text is required",
    "string.min": "Comment text must be at least 1 character",
    "string.max": "Comment text cannot exceed 500 characters",
  }),
  parentComment: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/, "valid MongoDBObjectId")
    .optional()
    .messages({
      "string.pattern.base": "Invalid parent comment ID format",
    }),
});

export const validateComment = (data: any) => {
  return commentValidationSchema.validate(data, { abortEarly: false });
};
