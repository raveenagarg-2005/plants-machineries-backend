import { Request, Response, NextFunction } from "express-serve-static-core";
import { sendApiResponseHelper } from "../helper/response/response.helper";

export function apiResponseMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.sendApiResponse = (result) => sendApiResponseHelper(res, result);

  next();
}
