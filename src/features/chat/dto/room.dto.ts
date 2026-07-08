import { z } from "zod";
import { RoomQueryTypes } from "../models/room.model";
import { validateObjectId } from "../../../utils/mongo.helper";
import { RoomMemberRoles } from "../models/roomMember.model";
import { Types } from "mongoose";
import { MessageTypes } from "../models/roomMessage.model";

export const objectIdSchema = z
  .string()
  .refine((val) => Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  })
  .transform((val) => new Types.ObjectId(val));

export const createRoomSchema = z
  .object({
    machineryId: z.string().transform((val) => validateObjectId(val)),

    sellerId: z.string().transform((val) => validateObjectId(val)),
    queryDetails: z.object({
      queryType: z.enum(Object.values(RoomQueryTypes)),
      message: z.string().min(1, "Message cannot be empty"),
      phoneNumber: z
        .string()
        .trim()
        .regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number"),
      offerPrice: z
        .number()
        .positive("Offer price must be greater than 0")
        .optional(),
    }),
  })
  .superRefine((data, ctx) => {
    if (
      data.queryDetails.queryType === RoomQueryTypes.MAKE_OFFER &&
      data.queryDetails.offerPrice == null
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["queryDetails", "offerPrice"],
        message: "Offer price is required when making an offer",
      });
    }
  })

  .strict();
export type CreateRoomDto = z.infer<typeof createRoomSchema>;


const allowedRoomMembers = [...Object.values(RoomMemberRoles), "all"] as const;
const allowedRoomQueryTypes = [...Object.values(RoomQueryTypes), "all"] as const;


const validDateString = z
  .string()
  .refine(
    (val) => !isNaN(Date.parse(val)),
    "Invalid date format"
  )
  .transform((val) => new Date(val));

export const GetRoomFilterSchema = z.object({
  role: z
    .enum(allowedRoomMembers)
    .optional()
    .default("all"),

  queryType: z
    .enum(allowedRoomQueryTypes)
    .optional()
    .default("all"),

  fromDate: validDateString.optional(),

  toDate: validDateString.optional(),
})
  .refine(
    (data) => {
      const hasFrom = !!data.fromDate;
      const hasTo = !!data.toDate;

      return hasFrom === hasTo;
    },
    {
      message: "Both fromDate and toDate must be provided together",
      path: ["fromDate"],
    }
  )
  .refine(
    (data) => {
      if (data.fromDate && data.toDate) {
        return data.fromDate <= data.toDate;
      }
      return true;
    },
    {
      message: "fromDate must be before or equal to toDate",
      path: ["toDate"],
    }
  );

export type GetRoomFilterDto = z.infer<typeof GetRoomFilterSchema>;



export const RoomMessageSchema = z
  .object({
    messageType: z.enum(Object.values(MessageTypes)),
    documentType: z.string().optional(),
    url: objectIdSchema.optional(),
    message: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.messageType === MessageTypes.ATTACHMENT && !data.url) {
      ctx.addIssue({
        path: ["url"],
        message: "URL is required when messageType is ATTACHMENT",
        code: z.ZodIssueCode.custom,
      });
    }
  });
export type RoomMessageInput = z.infer<typeof RoomMessageSchema>;

