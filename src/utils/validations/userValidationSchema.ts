import Joi, { ObjectSchema } from "joi";

// Registration Schema
export const registrationSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase().messages({
    "any.required": "Email is required",
    "string.email": "Invalid email format",
  }),
  password: Joi.string().min(6).required().messages({
    "any.required": "Password is required",
    "string.min": "Password must be at least 6 characters",
  }),
  role: Joi.string()
    .valid("seller", "buyer")
    .required()
    .messages({
      "any.required": "Role is required",
      "any.only": "Role must be one of seller or buyer",
    }),
  firstName: Joi.string().max(50).required().trim().messages({
    "string.max": "First name cannot exceed 50 characters",
  }),
  lastName: Joi.string().max(50).required().trim().messages({
    "string.max": "Last name cannot exceed 50 characters",
  }),
  // phone: Joi.string().required()
  //   .pattern(/^[+]?\d{1,14}$/)
  //   .messages({
  //     "string.pattern.base": "Invalid phone number format",
  //   }),
  phone: Joi.string()
    .trim()
    .required()
    .pattern(/^\+[1-9]\d{1,14}$/)
    .messages({
      "string.empty": "Phone number is required",
      "any.required": "Phone number is required",
      "string.pattern.base":
        "Phone number must be in international format (e.g. +919876543210)",
    }),
  // address: Joi.object({
  //   street: Joi.string().trim(),
  //   city: Joi.string().trim(),
  //   state: Joi.string().trim(),
  //   country: Joi.string().trim().required(),
  //   zipCode: Joi.string().trim(),
  // }).optional(),
  address: Joi.object({
    street: Joi.string().trim().allow(""),
    city: Joi.string().trim().allow(""),
    state: Joi.string().trim().allow(""),
    country: Joi.string()
      .trim()
      .required()
      .messages({
        "string.empty": "Country is required",
        "any.required": "Country is required",
      }),
    zipCode: Joi.string().trim().allow(""),
  }).optional(),
  companyName: Joi.string()
    .max(100)
    .trim()
    .when("role", {
      is: "agency",
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .messages({
      "any.required": "Company name is required for agency role",
      "string.max": "Company name cannot exceed 100 characters",
    }),



  isVerified: Joi.boolean().default(false),
});

// Login Schema
export const loginSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase().messages({
    "any.required": "Email is required",
    "string.email": "Invalid email format",
  }),
  password: Joi.string()
    .required()
    .messages({
      "any.required": "Password is required",
      "string.empty": "Password cannot be empty",
    }),
  fcmToken: Joi.string().optional().messages({
    "string.base": "FCM token must be a string",
  }),

  deviceId: Joi.string().optional().messages({
    "string.base": "Device ID must be a string",
  }),
  role: Joi.string().valid("admin", "buyer", "seller").optional().messages({
    "any.required": "Role is required",
    "any.only": "Role must be either 'admin' or 'user'",
  }),
});

// Generic Validator
export const validateData = <T>(schema: ObjectSchema, data: T) => {
  return schema.validate(data, { abortEarly: false });
};

// Specific Validators
export const validateRegistration = <T>(data: T) =>
  validateData(registrationSchema, data);
export const validateLogin = <T>(data: T) => validateData(loginSchema, data);
