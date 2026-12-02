import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import globalErrorHandler from "./middleware/error.middleware";
import notFound from "./middleware/notFound";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";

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

// Module routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);

// Not Found (404) Middleware
app.use(notFound);

// Global Error Handling Middleware (must be last)
app.use(globalErrorHandler);

export default app;
