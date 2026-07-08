import Joi from "joi";

//** Bid Validation Schema */

export const bidValidationSchema = Joi.object({
  amount: Joi.number().min(1).required().messages({
    "any.required": "Bid amount is required",
    "number.min": "Bid amount must be at least 1",
  }),
  // bidder: objectId.required().messages({
  //   "any.required": "Bidder ID is required",
  //   "string.pattern.name": "Invalid bidder ID format",
  // }),
  // auction: objectId.required().messages({
  //   "any.required": "Auction ID is required",
  //   "string.pattern.name": "Invalid auction ID format",
  // }),
});

export const validateBid = (data: any) => {
  return bidValidationSchema.validate(data, { abortEarly: false });
};
