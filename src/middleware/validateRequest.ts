import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import AppError, { type TErrorDetail } from "../utils/AppError.js";

type TRequestSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

// Usage: router.post("/", validateRequest({ body: createEventSchema }), controller)
const validateRequest = (schemas: TRequestSchemas) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: TErrorDetail[] = [];
    const parts = ["params", "query", "body"] as const;

    for (const part of parts) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);

      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length ? issue.path.join(".") : part,
            message: issue.message,
          });
        }
      } else if (part === "body") {
        // Use the cleaned data (trimmed strings, unknown keys removed)
        req.body = result.data;
      } else if (part === "params") {
        Object.assign(req.params, result.data);
      }
      // req.query is read-only in Express 5, so it is validated but not replaced
    }

    if (errors.length) {
      throw new AppError(400, "Validation Error", errors);
    }

    next();
  };
};

export default validateRequest;
