import Joi from "joi";
import {
  auctionObj,
  getObjectAuction,
} from "./validations-objects/objectsFile";

// Auction Details Validation Schema
export const auctionDetailsValidationSchema = Joi.object(auctionObj);
export const onlyAuctionDetailsValidationSchema = Joi.object(
  getObjectAuction(false)
);

// Validate auction details data
export const validateAuctionDetails = (data: any) => {
  return onlyAuctionDetailsValidationSchema.validate(data, {
    abortEarly: false,
  });
};
