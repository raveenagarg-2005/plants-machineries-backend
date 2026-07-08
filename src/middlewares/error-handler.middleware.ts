import { Request, Response, NextFunction } from "express";
import { ApiError } from "../helper/error-handler/ApiError";

const getErrorLocation = (err: unknown): string | null => {
  try {
    const stack = (err as any)?.stack;
    if (typeof stack !== "string") return null;
    return stack.split("\n")[1]?.trim() ?? null;
  } catch {
    return null;
  }
};

export function routeNotFound(
  _req: Request,
  _res: Response,
  next: NextFunction
) {
  return next(
    new ApiError(
      404,
      "Route not found. Please recheck the API endpoint.",
      null,
      { errorKey: "ROUTE_NOT_FOUND" }
    )
  );
}

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) => {

  console.error("[ERROR]", {
    name: (err as any)?.name,
    message: (err as any)?.message,
    location: getErrorLocation(err),
    request: {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userId: req?.user?.id ?? null,
    },
  });
  /* ---------------- JSON parse error ---------------- */
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      statusCode: 400,
      success: false,
      message: "Invalid JSON in request body",
      errorKey: "INVALID_JSON",
      data: null,
    });
    return
  }

  /* ---------------- Custom API error ---------------- */
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      statusCode: err.statusCode,
      success: err.success,
      message: err.message,
      errorKey: err.errorKey ?? null,
      error: err.error ?? null,
    });
    return
  }

  /* ---------------- Fallback error ---------------- */
  res.status(500).json({
    statusCode: 500,
    success: false,
    message: "Internal server error",
    errorKey: "INTERNAL_ERROR",
    error: null,
  });
  return
};
