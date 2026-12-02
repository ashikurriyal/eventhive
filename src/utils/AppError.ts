export type TErrorDetail = {
  field: string;
  message: string;
};

// Custom error with an HTTP status code.
// Services throw it, the global error handler turns it into a JSON response.
class AppError extends Error {
  statusCode: number;
  errors: TErrorDetail[] | undefined;

  constructor(statusCode: number, message: string, errors?: TErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export default AppError;
