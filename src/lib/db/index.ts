import { drizzle, type AnyD1Database } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";

declare global {
  interface CloudflareEnv {
    DB: AnyD1Database;
  }
}
export function getDb() {
  return drizzle(getCloudflareContext().env.DB, { schema });
}
