import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const dir = new URL("../../drizzle/migrations/", import.meta.url);
const file = readdirSync(dir).find((name) => name.endsWith("referral_safeguards.sql")) ?? "";
const migration = readFileSync(new URL(file, dir), "utf8");

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const referrer = id(1);
const buyer = id(2);
const stranger = id(3);
const seller = id(4);
const admin = id(5);
const sale = id(10);
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE TYPE transaction_status AS ENUM ('pending','completed','held','released','disputed','refunded','failed');
    CREATE TYPE app_role AS ENUM ('admin','user');
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text);
    CREATE TABLE auth.sessions(user_id uuid, ip inet, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
    CREATE TABLE profiles(id uuid, username text, display_name text);
    CREATE TABLE products(id uuid, title text);
    CREATE TABLE user_roles(user_id uuid, role app_role);
    CREATE TABLE notifications(user_id uuid, type text, title text, body text, link text, data jsonb);
    CREATE TABLE transactions(id uuid PRIMARY KEY, product_id uuid, buyer_id uuid, seller_id uuid, amount numeric,
      currency text DEFAULT 'PLN', status transaction_status, source text DEFAULT 'purchase', stripe_env text DEFAULT 'live',
      affiliate_user_id uuid, affiliate_amount numeric, seller_amount numeric, released_at timestamptz, created_at timestamptz DEFAULT now());
    CREATE TABLE transaction_audit_logs(transaction_id uuid, user_id uuid, ip_address text, created_at timestamptz DEFAULT now());
    CREATE TABLE affiliate_payouts(id uuid DEFAULT gen_random_uuid(), user_id uuid, amount numeric, currency text, status text, environment text, created_at timestamptz DEFAULT now());
  `);
  await db.exec(migration);
  await db.exec(`CREATE TRIGGER paid AFTER UPDATE OF status ON transactions FOR EACH ROW EXECUTE FUNCTION notify_on_transaction_paid();`);
}, 30000);
afterAll(async () => { await db?.close(); });

beforeEach(async () => {
  await db.exec(`
    TRUNCATE auth.users, auth.sessions, user_roles, notifications, transactions, transaction_audit_logs, affiliate_payouts, referral_reviews;
    INSERT INTO auth.users VALUES ('${referrer}','ania.k@gmail.com'), ('${buyer}','kupujacy@wp.pl'), ('${stranger}','obcy@wp.pl');
    INSERT INTO auth.sessions(user_id, ip) VALUES ('${referrer}','203.0.113.7'), ('${referrer}','2001:db8:1:2::aa');
    INSERT INTO user_roles VALUES ('${admin}','admin');
    INSERT INTO transactions(id, buyer_id, seller_id, amount, status, affiliate_user_id, affiliate_amount, seller_amount)
      VALUES ('${sale}','${buyer}','${seller}', 600, 'pending', '${referrer}', 120, 400);
  `);
});

const assess = async (buyerId: string, ips: string[]) =>
  (await db.query<{ v: string }>("SELECT assess_referral($1,$2,$3) AS v", [referrer, buyerId, ips])).rows[0]?.v;
const withdraw = () =>
  db.query<{ amount: string }>("SELECT amount FROM reserve_affiliate_withdrawal($1,'live',100)", [referrer]);

describe("who earns a commission", () => {
  it("pays normally when the buyer is someone else, even with an unreadable address", async () => {
    expect(await assess(buyer, ["198.51.100.20", "unknown"])).toBe("ok");
  });
  it("never pays for a purchase made by the referrer's own mailbox", async () => {
    await db.exec(`UPDATE auth.users SET email='AniaK+zakupy@gmail.com' WHERE id='${buyer}'`);
    expect(await assess(buyer, [])).toBe("blocked");
    expect(await assess(referrer, [])).toBe("blocked");
  });
  it("sends a purchase from the referrer's own connection to review instead of refusing it", async () => {
    expect(await assess(buyer, ["203.0.113.7"])).toBe("review");
    expect(await assess(buyer, ["2001:db8:1:2:ffff::1"])).toBe("review");
  });
  it("does not match addresses inside private networks", async () => {
    await db.exec(`INSERT INTO auth.sessions(user_id, ip) VALUES ('${referrer}','192.168.0.5')`);
    expect(await assess(buyer, ["192.168.0.5"])).toBe("ok");
  });
});

describe("a commission under review", () => {
  beforeEach(async () => {
    await db.exec(`
      INSERT INTO referral_reviews(transaction_id, reason) VALUES ('${sale}','same_network');
      UPDATE transactions SET status='held' WHERE id='${sale}';
      UPDATE transactions SET status='released', released_at=now() WHERE id='${sale}';
    `);
  });
  const resolve = (approve: boolean) => db.query("SELECT resolve_referral_review($1,$2,$3)", [sale, approve, admin]);

  it("tells the administrator and cannot be withdrawn yet", async () => {
    const told = await db.query("SELECT 1 FROM notifications WHERE user_id=$1 AND type='referral_review'", [admin]);
    expect(told.rows).toHaveLength(1);
    await expect(withdraw()).rejects.toThrow();
  });
  it("is withdrawn in full once approved", async () => {
    await resolve(true);
    expect(Number((await withdraw()).rows[0]?.amount)).toBe(120);
  });
  it("goes back to the creator once rejected, and only once", async () => {
    await resolve(false);
    await resolve(false);
    const { rows } = await db.query<{ s: string; a: string }>("SELECT seller_amount s, affiliate_amount a FROM transactions");
    expect([Number(rows[0]?.s), Number(rows[0]?.a)]).toEqual([520, 0]);
    await expect(withdraw()).rejects.toThrow();
  });
});

describe("the check before a withdrawal", () => {
  const flag = async () =>
    (await db.query<{ n: number }>("SELECT flag_referral_commissions($1) AS n", [referrer])).rows[0]?.n;

  it("stops a commission bought from a connection the referrer signed in from later", async () => {
    await db.exec(`
      UPDATE transactions SET status='released', released_at=now();
      INSERT INTO transaction_audit_logs VALUES ('${sale}','${buyer}','203.0.113.7');
    `);
    expect(await flag()).toBe(1);
    await expect(withdraw()).rejects.toThrow();
  });
  it("leaves an honest commission alone", async () => {
    await db.exec(`
      UPDATE transactions SET status='released', released_at=now();
      INSERT INTO transaction_audit_logs VALUES ('${sale}','${buyer}','198.51.100.20');
    `);
    expect(await flag()).toBe(0);
    expect(Number((await withdraw()).rows[0]?.amount)).toBe(120);
  });
  it("does not stop an approved commission again", async () => {
    await db.exec(`
      UPDATE transactions SET status='released', released_at=now();
      INSERT INTO transaction_audit_logs VALUES ('${sale}','${buyer}','203.0.113.7');
      INSERT INTO referral_reviews(transaction_id, reason, status) VALUES ('${sale}','same_network','approved');
    `);
    expect(await flag()).toBe(0);
  });
});
