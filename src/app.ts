import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import globalErrorHandler from "./middleware/error.middleware";
import notFound from "./middleware/notFound";

const app: Application = express();

// Parsers & CORS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root route (health check)
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

// Module routes will be mounted here: /api/v1/auth, /api/v1/events, /api/v1/bookings

// Not Found (404) Middleware
app.use(notFound);

// Global Error Handling Middleware (must be last)
app.use(globalErrorHandler);

export default app;
