import app from "./app.js";
import config from "./config/env.js";
import { initDB } from "./config/db.js";

const main = async () => {
  try {
    await initDB();
    app.listen(config.port, () => {
      console.log(`EventHive server is running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start the server:", error);
    process.exit(1);
  }
};

main();
