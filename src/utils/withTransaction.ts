import type { PoolClient } from "pg";
import { pool } from "../config/db.js";

// Runs several queries on ONE connection as a single all-or-nothing unit.
// Any thrown error -> ROLLBACK (nothing is saved). Success -> COMMIT.
const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // Always give the connection back to the pool
    client.release();
  }
};

export default withTransaction;
