import { Request, Response, NextFunction } from "express";
import Joi from "joi";
import { ApiError } from "../helper/error-handler/ApiError";
import { ParsedQs } from "qs";
// common/middleware/validate.ts
import { z } from "zod";
interface IValidateInput<
  B = any,
  Q extends ParsedQs = ParsedQs,
  P extends Record<string, any> = any,
> {
  body?: Joi.ObjectSchema<B>;
  query?: Joi.ObjectSchema<Q>;
  params?: Joi.ObjectSchema<P>;
}

export function validateInputDto<
  B = any,
  Q extends ParsedQs = ParsedQs,
  P extends Record<string, any> = any,
>(schemas: IValidateInput<B, Q, P>) {
  return (req: Request<P, any, B, Q>, _res: Response, next: NextFunction) => {
    if (schemas.body) {
      const { error, value } = schemas.body.validate(req.body, {
        abortEarly: false, // ✅ collect ALL errors
        allowUnknown: false,
        stripUnknown: false,
      });

      if (error) {
        throw new ApiError(
          400,
          "Invalid input body",
          error.details.map((d) => d.message),
        );
      }

      req.body = value as B;
    }

    if (schemas.query) {
      const { error, value } = schemas.query.validate(req.query, {
        abortEarly: false,
        allowUnknown: false,
        stripUnknown: false,
      });

      if (error) {
        throw new ApiError(
          400,
          "Invalid input query",
          error.details.map((d) => d.message),
        );
      }

      req.query = value as Q;
    }

    if (schemas.params) {
      const { error, value } = schemas.params.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        throw new ApiError(
          400,
          "Invalid input params",
          error.details.map((d) => d.message),
        );
      }

      req.params = value as P;
    }

    next();
  };
}

export function formatZodErrors(err: any) {
  if (err instanceof z.ZodError) {
    return err.issues.map((e) => ({
      path: e.path.join(".") || null,
      message: e.message,
      code: e.code,
    }));
  }

  return err.message ?? err;
}

export const validateZodInputDto =
  ({
    body,
    query,
    params,
  }: {
    body?: z.ZodTypeAny;
    query?: z.ZodTypeAny;
    params?: z.ZodTypeAny;
  }) =>
    (req: Request, _res: Response, next: NextFunction) => {
      try {
        req.validated = {};

        if (body) req.validated.body = body.parse(req.body);
        if (query) req.validated.query = query.parse(req.query);
        if (params) req.validated.params = params.parse(req.params);

        next();
      } catch (err: any) {
        const formatted = formatZodErrors(err);
        throw new ApiError(400, "Invalid request payload", formatted);
      }
    };
