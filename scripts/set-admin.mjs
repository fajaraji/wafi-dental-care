import { pbkdf2Sync, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  password = process.env.ADMIN_PASSWORD;
if (
  !email ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  !password ||
  password.length < 14
)
  throw Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 14 characters).");
const salt = randomBytes(16).toString("hex"),
  iterations = 100000;
const digest = pbkdf2Sync(password, salt, iterations, 64, "sha512").toString(
  "hex",
);
const dir = mkdtempSync(join(tmpdir(), "wafi-admin-")),
  file = join(dir, "admin.sql");
const sql =
  "INSERT INTO admin_users(email,password_hash,name,role,is_active) VALUES ('" +
  email.replaceAll("'", "''") +
  "','" +
  iterations +
  ":" +
  salt +
  ":" +
  digest +
  "','Admin Wafi','admin',1) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,is_active=1;";
try {
  writeFileSync(file, sql, { mode: 0o600 });
  const cli =
    process.env.WRANGLER_JS ||
    fileURLToPath(
      new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url),
    );
  const result = spawnSync(
    process.execPath,
    [
      cli,
      "d1",
      "execute",
      "wafi-dental-care-db",
      process.argv.includes("--remote") ? "--remote" : "--local",
      "--file",
      file,
    ],
    { stdio: "inherit" },
  );
  process.exitCode = result.status ?? 1;
} finally {
  unlinkSync(file);
  rmdirSync(dir);
}
