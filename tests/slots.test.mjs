import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";

function fixture() {
  const db = new DatabaseSync(":memory:");
  const dir = new URL("../migrations/", import.meta.url);
  for (const name of readdirSync(dir).sort())
    db.exec(readFileSync(new URL(name, dir), "utf8"));
  return db;
}
test("original catalog and foreign-key references survive a fresh migration", () => {
  const db = fixture();
  for (const [table, total] of [
    ["services", 17],
    ["doctors", 5],
    ["doctor_schedules", 29],
    ["testimonials", 8],
    ["blog_posts", 4],
  ])
    assert.equal(
      db.prepare("SELECT count(*) AS n FROM " + table).get().n,
      total,
    );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  assert.equal(db.prepare("SELECT count(*) AS n FROM admin_users").get().n, 0);
});
test("appointments exclude overlapping durations, allow adjacent slots and release cancelled holds", () => {
  const db = fixture();
  const add = db.prepare(
    "INSERT INTO bookings(booking_code,doctor_id,service_id,booking_date,time_slot,duration_minutes,total_amount,status) VALUES(?,1,1,'2030-01-02',?,?,100,'pending')",
  );
  add.run("first", "09:00", 90);
  assert.throws(() => add.run("overlaps", "10:00", 30), /slot occupied/);
  add.run("adjacent", "10:30", 30);
  db.prepare(
    "UPDATE bookings SET status='cancelled' WHERE booking_code='first'",
  ).run();
  add.run("replacement", "09:30", 30);
  assert.throws(
    () =>
      db
        .prepare(
          "UPDATE bookings SET status='confirmed' WHERE booking_code='first'",
        )
        .run(),
    /slot occupied/,
  );
});
