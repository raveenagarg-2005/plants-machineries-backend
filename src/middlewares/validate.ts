import { Request, Response, NextFunction } from "express";
import { ObjectSchema } from "joi";

export const validateRequest = (schema: ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, { abortEarly: true });
    if (error) {
      const detail = error?.details[0];
      res.status(400).json({
        status: "error",
        message: detail.message,
        key: detail.path.join("."),
        allowedValues: detail.context?.value || null,
      });
      return;
    }

    req.body = value;
    next();
  };
};
