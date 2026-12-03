import type { TAuthUser } from "./index.js";

// Declaration merging: add "user" to Express's Request type
// so "req.user" compiles under strict mode
declare global {
  namespace Express {
    interface Request {
      user?: TAuthUser;
    }
  }
}
