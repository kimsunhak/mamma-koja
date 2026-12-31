import type { Pool } from "pg";

export async function emptyDatabase(db: Pool): Promise<void> {
  await db.query(
    "TRUNCATE users, families, watch_pairings RESTART IDENTITY CASCADE"
  );
}
