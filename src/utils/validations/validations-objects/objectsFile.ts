import Joi from "joi";
import mongoose from "mongoose";

// Reusable ObjectId pattern
export const objectId = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/, "valid MongoDB ObjectId")
  .messages({
    "string.pattern.name": "Invalid MongoDB ObjectId format",
  });

export const machineryObj = {
  title: Joi.string().required().messages({
    "any.required": "Title is required",
  }),
  description: Joi.string().required().messages({
    "any.required": "Description is required",
  }),
  details: Joi.string().required().messages({
    "any.required": "Details are required",
  }),
  features: Joi.string().required().messages({
    "any.required": "Features are required",
  }),
  modelNo: Joi.string().required().messages({
    "any.required": "Model number is required",
  }),
  modelYear: Joi.string().required().messages({
    "any.required": "Model year is required",
  }),
  sku: Joi.string().required().messages({
    "any.required": "SKU is required",
  }),
  serialNo: Joi.string().required().messages({
    "any.required": "Serial number is required",
  }),
  hours: Joi.number().default(0).required().messages({
    "any.required": "Hours is required",
    "number.positive": "Hours must be a positive number",
  }),
  condition: Joi.string()
    .valid("new", "used", "refurbished")
    .default("used")
    .required()
    .messages({
      "any.required": "Condition is required",
      "any.only": "Condition must be 'new', 'used', or 'refurbished'",
    }),

  location: Joi.string().required().messages({
    "any.required": "Location is required",
  }),
  price: Joi.number().min(0).messages({
    "number.min": "Price cannot be negative",
  }),
  units: Joi.number().integer().min(1).max(100).required().messages({
    "any.required": "Units are required",
    "number.min": "Units must be at least 1",
    "number.max": "Units cannot exceed 100",
  }),
  kilometers: Joi.number()
    .integer()
    .min(0)
    .max(9999999999)
    .required()
    .messages({
      "any.required": "kilometers are required",
      "number.min": "kilometers must be at least 0",
      "number.max": "kilometers cannot exceed 9,999,999,999",
    }),

  thumbnail: objectId.required().messages({
    "any.required": "thumbnail is required",
  }),
  images: Joi.array().items(objectId.required()).min(1).required().messages({
    "array.base": "Images must be an array",
    "array.min": "At least one image is required",
    "any.required": "Images are required",
  }),

  videos: Joi.array()
    .items(
      Joi.string().uri().messages({
        "string.uri": "Each video must be a valid URL",
      }),
    )
    .messages({
      "array.base": "Videos must be an array",
    }),
  unitsType: Joi.string()
    .valid("units", "sets")
    .default("units")
    .required()
    .messages({
      "any.required": "Units type is required",
      "any.only": "Units type must be either 'units' or 'sets'",
    }),

  runningType: Joi.string()
    .valid("hours", "km")
    .empty("")
    .when("condition", {
      is: Joi.valid("used", "refurbished"),
      then: Joi.required(),
      otherwise: Joi.optional(),
    })
    .messages({
      "any.required": "runningType is required",
      "any.only": "runningType must be either 'hours' or 'km'",
    }),
  category: objectId.required().messages({
    "any.required": "Category is required",
  }),
  subCategory: objectId.required().messages({
    "any.required": "Subcategory is required",
  }),
  brand: objectId.required().messages({
    "any.required": "Brand is required",
  }),

  classified: objectId.optional().messages({
    "string.pattern.base": "Classified ID must be a valid MongoDB ObjectId",
  }),
  auction: objectId.optional().messages({
    "string.pattern.base": "Auction ID must be a valid MongoDB ObjectId",
  }),

  viewCount: Joi.number().integer().min(0).default(0).messages({
    "number.min": "View count cannot be negative",
  }),
  isPremium: Joi.boolean().default(false),
  isAuctionAllow: Joi.boolean().default(false),
  isInspected: Joi.boolean().default(false),
  isMakeOfferable: Joi.boolean().default(false),
  isVerifiedSellerItem: Joi.boolean().default(false),
  type_wise: Joi.array()
    .items(
      Joi.string().valid("standard", "inspected", "no-reserve").messages({
        "any.only": "Type must be 'standard', 'inspected', or 'no-reserve'",
      }),
    )
    .min(1)
    // .required() make it oprtional for now beacuse we are not using it in the form
    .messages({
      "array.base": "Type wise must be an array",
      "array.min": "At least one type must be selected",
      // "any.required": "Type wise is required",
    }),
  listings: Joi.string()
    .valid("premium", "buy_now", "auction")
    .required()
    .messages({
      "any.only": "Listings Type must be 'premium', 'buy_now', or 'auction'",
      "any.required": "Listings Type is required",
    }),
};

const getObjectAuction = (isWithMachineryObj: boolean = true) => {
  return {
    ...(isWithMachineryObj ? machineryObj : {}), // Include machineryObj if true
    auctionType: Joi.alternatives()
      .try(
        Joi.string().valid("standard", "inspected", "no-reserve"),
        Joi.array()
          .items(Joi.string().valid("standard", "inspected", "no-reserve"))
          .min(1),
      )
      .required()
      .messages({
        "any.required": "Auction type is required",
        "any.only": "Auction type must be standard, inspected, or no-reserve",
      }),
    startPrice: Joi.number().min(0).required().messages({
      "any.required": "Start price is required",
      "number.min": "Start price cannot be negative",
    }),
    bidIncrement: Joi.number().min(1).required().messages({
      "any.required": "Bid increment is required",
      "number.min": "Bid increment must be at least 1",
    }),
    currentBid: Joi.number().min(0).messages({
      "any.required": "Current bid is required",
      "number.min": "Current bid cannot be negative",
    }),
    startDate: Joi.date().required().messages({
      "any.required": "Start date is required",
      "date.base": "Invalid date format",
    }),
    endDate: Joi.date().greater(Joi.ref("startDate")).required().messages({
      "any.required": "End date is required",
      "date.greater": "End date must be after start date",
      "date.base": "Invalid date format",
    }),
    status: Joi.string()
      .valid("upcoming", "active", "closed")
      .required()
      .messages({
        "any.required": "Status is required",
        "any.only": "Status must be upcoming, active, or closed",
      }),
    machinery: objectId.optional().messages({
      "string.pattern.base": "Machinery ID must be a valid MongoDB ObjectId",
    }),
    seller_id: objectId.optional().messages({
      "string.pattern.base": "Seller ID must be a valid MongoDB ObjectId",
    }),
    bids: Joi.array().items(objectId).default([]).messages({
      "string.pattern.name": "Invalid bid ID format in bids array",
    }),
  };
};

// Export schema
export const auctionObj = getObjectAuction();
export { getObjectAuction };

export const classifiedObj = {
  ...machineryObj,
  type: Joi.string()
    .valid("standard", "make-offer", "premium")
    .required()
    .default("standard")
    .messages({
      "any.required": "Classified type is required",
      "any.only": "Classified type must be standard, make-offer, or premium",
    }),
};

export const faqObj = {
  selection_name: Joi.string()
    .valid("listings", "auctions")
    .required()
    .messages({
      "any.required": "Selection name is required",
      "any.only": "Selection name must be standard, listings, or auctions",
    }),
  question_type: Joi.string().valid("buyer", "seller").required().messages({
    "any.required": "Question type is required",
    "any.only": "Question type must be standard, buyer, or seller",
  }),
  question: Joi.string().required().messages({
    "any.required": "Question is required",
  }),
  answer: Joi.string().required().messages({
    "any.required": "Answer is required",
  }),
};

export const inspectionObj = {
  machinery: objectId.required().messages({
    "string.pattern.base": "Machinery ID must be a valid MongoDB ObjectId",
    "any.required": "Machinery ID is required",
  }),
  sections: Joi.array()
    .items(
      Joi.object({
        headline: Joi.string().required().messages({
          "string.empty": "Section headline is required",
        }),

        items: Joi.array()
          .items(
            Joi.object({
              label: Joi.string().required().messages({
                "string.empty": "Label is required",
              }),
              value: Joi.string().allow("", null),
            }),
          )
          .required()
          .messages({
            "array.base": "items must be an array",
            "any.required": "items array is required",
          }),
      }),
    )
    .required()
    .messages({
      "array.base": "Sections must be an array",
      "any.required": "Sections are required",
    }),
};

export const validateMachineryObj = {
  machinery: objectId.required().messages({
    "string.pattern.base": "Machinery ID must be a valid MongoDB ObjectId",
    "any.required": "Machinery ID is required",
  }),
  mediaType: Joi.string().valid("image", "video").required(),
  type: Joi.when("mediaType", {
    is: "image",
    then: Joi.string()
      .valid(
        "Exterior",
        "Cabin",
        "Engine",
        "Hydraulics",
        "Tools",
        "Undercarriage",
        "Tires",
      )
      .required(),
    otherwise: Joi.forbidden(),
  }),
  urls: Joi.array()
    .items(Joi.string().uri().required())
    .min(1)
    .required()
    .messages({
      "array.base": "URLs must be an array of strings",
      "string.uri": "Each URL must be a valid URI",
    }),
};

// sellByInquiry.validation.ts

export const sellByInquiryRequestObj = {
  interested_in: Joi.array()
    .items(Joi.string().valid("listing-ad", "auction"))
    .required()
    .messages({
      "any.required": `"interested_in" is required`,
      "array.includes": `"interested_in" must contain valid types`,
    }),

  clientName: Joi.string().min(2).trim().required().messages({
    "string.empty": "Client name is required",
    "string.min": "Client name must be at least 2 characters",
  }),

  clientEmail: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "string.empty": "Email is required",
  }),

  clientPhone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .required()
    .messages({
      "string.pattern.base": "Please enter a valid phone number",
      "string.empty": "Phone number is required",
    }),

  country: Joi.string().trim().required().messages({
    "string.empty": "Country is required",
  }),

  companyName: Joi.string().optional().allow("", null),

  message: Joi.string().max(500).optional().allow("", null).messages({
    "string.max": "Message cannot exceed 500 characters",
  }),

  website: Joi.string().uri().optional().allow("", null).messages({
    "string.uri": "Please enter a valid website URL",
  }),
};

export const contactUsObj = {
  firstName: Joi.string().required().messages({
    "any.required": "First name is required",
    "string.min": "First name must be at least 2 characters",
  }),
  lastName: Joi.string().min(2).required().messages({
    "any.required": "Last name is required",
    "string.min": "Last name must be at least 2 characters",
  }),
  email: Joi.string().email().required().messages({
    "any.required": "email is required",
    "string.email": "Invalid email format",
  }),
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .required()
    .messages({
      "any.required": "phone is required",
      "string.pattern.base": "Invalid phone number format",
    }),
  message: Joi.string().trim().max(500).min(10).required().messages({
    "any.required": "message is required",
    "string.min": "Message cannot be less than 10 characters",
    "string.max": "Message cannot exceed 500 characters",
  }),
};

export const validateMakeOfferObj = {
  machinery_id: objectId.required().messages({
    "string.pattern.base": "Machinery ID must be a valid MongoDB ObjectId",
    "any.required": "Machinery ID is required",
  }),
  fullName: Joi.string().min(2).max(100).required().messages({
    "string.base": "Full name must be a string",
    "string.empty": "Full name is required",
  }),
  email: Joi.string().email().required().messages({
    "string.email": "Email must be valid",
    "any.required": "Email is required",
  }),
  phoneNumber: Joi.string().min(7).max(15).required().messages({
    "string.empty": "Phone number is required",
  }),
  country: Joi.string().required().messages({
    "string.empty": "Country is required",
  }),
  mode_type: Joi.string()
    .valid("make-offer", "premium-availability")
    .required()
    .messages({
      "any.only":
        'Mode type must be either "make-offer" or "premium-availability"',
      "any.required": "Mode type is required",
    }),
  offerPrice: Joi.when("mode_type", {
    is: "make-offer",
    then: Joi.number().positive().required().messages({
      "number.base": "Offer price must be a number",
      "number.positive": "Offer price must be a positive number",
      "any.required": "Offer price is required for make-offer mode",
    }),
    otherwise: Joi.forbidden(),
  }),
  message: Joi.string().allow("", null),
};
const identitySchema = Joi.object({
  unique_id_no: Joi.string().required().messages({
    "string.base": "Unique id number  must be a string",
    "any.required": "Unique id number is required",
  }),
  documentType: Joi.string().required().messages({
    "string.base": "Document type must be a string",
    "any.required": "Document type is required",
  }),
  documentFrontUrl: objectId.required().messages({
    "string.pattern.base": "Document front URL must be a valid MongoDB ObjectId",
    "any.required": "Document front URL is required",
  }),

  documentBackUrl: objectId.required().messages({
    "string.pattern.base": "Document back URL must be a valid MongoDB ObjectId",
    "any.required": "Document back URL is required",
  }),

  selfieImage: objectId.required().messages({
    "string.pattern.base": "Selfie image must be a valid MongoDB ObjectId",
    "any.required": "Selfie image is required",
  }),
});
export const validateBecomeSellerObj = {
  fullName: Joi.string().min(2).max(500).required().messages({
    "string.base": "Full name must be a string",
    "string.empty": "Full name is required",
    "string.min": "Full name must be at least 2 characters",
    "any.required": "Full name is required",
  }),

  companyName: Joi.string().min(2).max(500).required().messages({
    "string.base": "Company name must be a string",
    "string.empty": "Company name is required",
    "string.min": "Company name must be at least 2 characters",
    "any.required": "Company name is required",
  }),

  companyEmail: Joi.string().email().required().messages({
    "string.email": "Company email must be valid",
    "string.empty": "Company email is required",
    "any.required": "Company email is required",
  }),

  companyPhone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .required()
    .messages({
      "string.pattern.base": "Company phone must be a valid phone number",
      "string.empty": "Company phone is required",
      "any.required": "Company phone is required",
    }),

  companyAddress: Joi.string().min(2).max(300).required().messages({
    "string.base": "Company address must be a string",
    "string.empty": "Company address is required",
    "any.required": "Company address is required",
  }),

  state: Joi.string().min(2).max(300).required().messages({
    "string.base": "State must be a string",
    "string.empty": "State is required",
    "any.required": "State is required",
  }),

  deals_in: Joi.array()
    .items(
      Joi.string().min(1).max(100).required().messages({
        "string.base": "Each deal must be a string",
        "string.empty": "Deal cannot be empty",
        "string.min": "Deal must have at least 2 characters",
        "string.max": "Deal must have at most 100 characters",
        "any.required": "Deal is required",
      }),
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Deals must be an array",
      "array.min": "At least one deal is required",
      "any.required": "Deals are required",
    }),

  businessType: Joi.array()
    .items(
      Joi.string().min(1).max(100).required().messages({
        "string.base": "Each businessType must be a string",
        "string.empty": "businessType cannot be empty",
        "string.min": "businessType must have at least 2 characters",
        "string.max": "businessType must have at most 100 characters",
        "any.required": "businessType is required",
      }),
    )
    .min(1)
    .required()
    .messages({
      "array.base": "businessType must be an array",
      "array.min": "At least one businessType is required",
      "any.required": "businessTypes are required",
    }),

  country: Joi.string().min(2).max(300).required().messages({
    "string.base": "Country must be a string",
    "string.empty": "Country is required",
    "any.required": "Country is required",
  }),

  tradeLicenseNumber: Joi.string().required().messages({
    "string.base": "Trade license number must be a string",
    "string.empty": "Trade license number is required",
    "any.required": "Trade license number is required",
  }),

  specialization: Joi.array()
    .items(
      Joi.string().min(2).max(500).required().messages({
        "string.base": "Each specialization must be a string",
        "string.empty": "Specialization cannot be empty",
        "string.min": "Specialization must have at least 2 characters",
        "string.max": "Specialization must have at most 100 characters",
        "any.required": "Specialization is required",
      }),
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Specialization must be an array",
      "array.min": "At least one specialization is required",
      "any.required": "Specialization is required",
    }),

  about: Joi.string().allow("", null).max(1000).messages({
    "string.base": "About section must be a string",
    "string.max": "About section must be at most 1000 characters",
  }),

  designation: Joi.string().allow("", null).max(100).messages({
    "string.base": "designation section must be a string",
    "string.max": "designation section must be at most 100 characters",
  }),
  establishedDate: Joi.string().allow("", null).isoDate().messages({
    "string.base": "Established date must be a string",
    "string.isoDate": "Established date must be in ISO 8601 format",
  }),

  website: Joi.string().uri().allow("", null).messages({
    "string.uri": "website URL must be a valid URI",
  }),

  documentUrl: objectId.required().messages({
    "string.pattern.base": "documentUrl ID  be a valid MongoDB ObjectId",
    "any.required": "documentUrl ID is required",
  }),

  companyLogo: objectId.required().messages({
    "string.pattern.base": "companyLogo   be a valid MongoDB ObjectId",
    "any.required": "companyLogo is required",
  }),


  identity: identitySchema.required().messages({
    "any.required": "Identity details are required",
  }),
};



export const validatePrivacyPolicyObj = {
  // title: Joi.string().min(3).max(200).required().messages({
  //   "string.base": "Title must be a string",
  //   "string.empty": "Title is required",
  //   "string.min": "Title must be at least 3 characters",
  //   "string.max": "Title must be at most 200 characters",
  //   "any.required": "Title is required",
  // }),

  type: Joi.string()
    .valid(
      "privacyPolicy",
      "termsConditions",
      "refundPolicy",
      "bookingCancellationPolicy",
    )
    .required()
    .messages({
      "any.only":
        "Type must be one of: privacyPolicy, termsConditions, refundPolicy, bookingCancellationPolicy",
      "string.empty": "Type is required",
      "any.required": "Type is required",
    }),

  body: Joi.string().min(10).required().messages({
    "string.base": "Body must be a string",
    "string.empty": "Body is required",
    "string.min": "Body must be at least 10 characters",
    "any.required": "Body is required",
  }),

  // isActive: Joi.boolean().messages({
  //   "boolean.base": "isActive must be true or false",
  // }),
};

export const validateNewsObj = {
  heading: Joi.string().min(3).max(300).required().messages({
    "string.base": "Heading must be a string",
    "string.empty": "Heading is required",
    "string.min": "Heading must be at least 3 characters",
    "string.max": "Heading must be at most 300 characters",
    "any.required": "Heading is required",
  }),
  thumbnail: Joi.string()
    .required()
    .custom((value, helpers) => {
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return helpers.error("any.invalid");
      }
      return value;
    })
    .messages({
      "string.base": "Thumbnail must be a valid Mongo ObjectId",
      "string.empty": "Thumbnail is required",
      "any.required": "Thumbnail is required",
      "any.invalid": "Thumbnail must be a valid Mongo ObjectId",
    }),

  content: Joi.string().min(10).required().messages({
    "string.base": "Content must be a string",
    "string.empty": "Content is required",
    "string.min": "Content must be at least 10 characters",
    "any.required": "Content is required",
  }),

  tags: Joi.array().items(Joi.string().min(1)).min(1).required().messages({
    "array.base": "Tags must be an array",
    "array.min": "At least one tag is required",
    "any.required": "Tags are required",
  }),

  news_category: Joi.string().required().messages({
    "string.base": "News category must be a string",
    "string.empty": "News category is required",
    "any.required": "News category is required",
  }),

  created_by: Joi.string()
    .custom((value, helpers) => {
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return helpers.error("any.invalid");
      }
      return value;
    })
    .required()
    .messages({
      "string.base": "created_by must be a string",
      "any.required": "created_by is required",
      "any.invalid": "created_by must be a valid ObjectId",
    }),

  estimatedReadTime: Joi.string()
    .pattern(/^\d+\smins\sread$/)
    .optional()
    .messages({
      "string.base": "estimatedReadTime must be a string",
      "string.pattern.base":
        "estimatedReadTime must follow the format 'X mins read'",
    }),

  news_category_id: Joi.string()
    .custom((value, helpers) => {
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return helpers.error("any.invalid");
      }
      return value;
    })
    .required()
    .messages({
      "string.base": "news_category_id must be a string",
      "any.required": "news_category_id is required",
      "any.invalid": "news_category_id must be a valid ObjectId",
    }),

  is_sponsored: Joi.boolean().optional().messages({
    "boolean.base": "is_sponsored must be a boolean",
  }),

  sponsored_by: Joi.when("is_sponsored", {
    is: true,
    then: Joi.string().min(1).required().messages({
      "string.base": "sponsored_by must be a string",
      "string.empty": "sponsored_by is required when is_sponsored is true",
      "any.required": "sponsored_by is required when is_sponsored is true",
    }),
    otherwise: Joi.string().allow(null, "").optional().messages({
      "string.base": "sponsored_by must be a string",
    }),
  }),

  media: Joi.alternatives()
    .try(
      Joi.object({
        url: Joi.string().uri().required().messages({
          "string.base": "media URL must be a string",
          "string.uri": "media URL must be a valid URI",
          "any.required": "media URL is required when media is provided",
        }),
        platform: Joi.string()
          .valid("YouTube", "Vimeo", "Instagram", "Twitter", "Other")
          .required()
          .messages({
            "string.base": "Platform must be a string",
            "any.only":
              "Platform must be one of: YouTube, Vimeo, Instagram, Twitter, Other",
            "any.required": "media platform is required",
          }),
      }),
      Joi.valid(null),
    )
    .optional(),
};
