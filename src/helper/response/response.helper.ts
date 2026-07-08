import { ApiError } from "../error-handler/ApiError";
import { ApiResponse } from "../error-handler/ApiResponse";
import { Response } from "express-serve-static-core";
import { IPaginationMeta } from "@/features/pagination/types/pagination.types";

function normalizeMessage(msg: string): string {
  if (!msg) return "Request completed.";
  msg = msg.trim();
  msg = msg.charAt(0).toUpperCase() + msg.slice(1);

  if (!/[.!?]$/.test(msg)) msg += ".";

  return msg;
}

export interface ISendResponse<T = any, M = any> {
  statusCode?: number;
  message?: string;

  data?: T;
  pagination?: IPaginationMeta;
  meta?: M;

  raw?: boolean;
}


export async function sendApiResponseHelper<
  T extends Response,
  K extends ISendResponse
>(res: T, result: K): Promise<void> {

  const {
    statusCode = 200,
    data,
    pagination,
    meta,
    raw = false
  } = result;

  let { message = "Request completed" } = result;

  message = normalizeMessage(message);

  if (statusCode >= 400) {
    throw new ApiError(statusCode, message, data);
  }
  if (raw) {
    res.status(statusCode).json({
      statusCode,
      message,
      pagination,
      meta,
      ...(typeof data === "object" && data !== null ? data : { data }),
    });

    return;
  }

  res.status(statusCode).json(
    new ApiResponse(statusCode, message, {
      data,
      pagination,
      meta,
    })
  );
}
