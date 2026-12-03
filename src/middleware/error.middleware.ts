import type { NextFunction, Request, Response } from "express";
import AppError, { type TErrorDetail } from "../utils/AppError.js";

// Global Error Handling Middleware (4 arguments -> Express treats it as an error handler)
const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: TErrorDetail[] | undefined;

  if (err instanceof AppError) {
    // Errors we throw on purpose from services / middleware
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err?.type === "entity.parse.failed") {
    // Broken JSON in the request body (thrown by express.json())
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err?.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token has expired";
  } else if (err?.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  } else if (err?.code === "23505") {
    // PostgreSQL: unique_violation
    statusCode = 409;
    message = "Resource already exists";
  } else if (err?.code === "23514" || err?.code === "23502") {
    // PostgreSQL: check_violation / not_null_violation
    statusCode = 400;
    message = "Invalid data: a database rule was violated";
  } else if (err?.code === "23503") {
    // PostgreSQL: foreign_key_violation
    statusCode = 400;
    message = "Invalid reference to a related resource";
  } else if (err?.code === "22P02" || err?.code === "22007" || err?.code === "22008") {
    // PostgreSQL: invalid text / datetime format
    statusCode = 400;
    message = "Invalid input format";
  } else if (err?.code === "22003") {
    // PostgreSQL: numeric_value_out_of_range (e.g. a huge total price)
    statusCode = 400;
    message = "A numeric value is out of range";
  }

  // Log only unexpected errors (never send the stack or SQL details to the client)
  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

export default globalErrorHandler;
