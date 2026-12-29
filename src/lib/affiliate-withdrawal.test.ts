import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../../drizzle/migrations/0028_migration.sql", import.meta.url), "utf8");
const start = migration.indexOf("CREATE OR REPLACE FUNCTION public.reserve_affiliate_withdrawal");
const reserveSql = migration.slice(start, migration.indexOf("$function$;", start) + "$function$;".length);
const user = "00000000-0000-0000-0000-000000000001";
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE TABLE transactions(affiliate_user_id uuid, affiliate_amount numeric, status text, stripe_env text);
    CREATE TABLE affiliate_payouts(id uuid DEFAULT gen_random_uuid(), user_id uuid, amount numeric, currency text, status text, environment text);
    INSERT INTO transactions VALUES ('${user}', 500, 'released', 'sandbox'), ('${user}', 120, 'released', 'live'), ('${user}', 80, 'held', 'live');
  `);
  await db.exec(reserveSql);
}, 30000);
afterAll(async () => { await db?.close(); });

const reserve = () => db.query<{ amount: string }>("SELECT amount FROM reserve_affiliate_withdrawal($1, 'live', 100)", [user]);

describe("affiliate withdrawal", () => {
  it("pays out only released commissions from real payments, and only once", async () => {
    expect(Number((await reserve()).rows[0]?.amount)).toBe(120);
    await expect(reserve()).rejects.toThrow();
  });
});
