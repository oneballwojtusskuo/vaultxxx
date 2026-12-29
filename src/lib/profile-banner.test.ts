import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe("creator banner storage boundary", () => {
  const db = new PGlite();
  const owner = "11111111-1111-4111-8111-111111111111";
  const base = "https://vaclvpxspkankuqjegvy.supabase.co/storage/v1/object/public/avatars/";
  beforeAll(async () => {
    await db.exec("CREATE TABLE public.profiles (id uuid PRIMARY KEY, banner_url text)");
    const migration = readFileSync("drizzle/migrations/0031_creator_profile_banner.sql", "utf8");
    const constraint = migration.split(";\n").find((statement) => statement.includes("ADD CONSTRAINT profiles_banner_own_image"));
    if (!constraint) throw new Error("Missing banner constraint");
    await db.exec(constraint);
    await db.query("INSERT INTO public.profiles (id) VALUES ($1)", [owner]);
  });
  afterAll(async () => { await db.close(); });
  it("allows the creator's own uploaded banner", async () => {
    await db.query("UPDATE public.profiles SET banner_url = $1 WHERE id = $2", [`${base}${owner}/banner.png`, owner]);
    const result = await db.query<{ banner_url: string }>("SELECT banner_url FROM public.profiles WHERE id = $1", [owner]);
    expect(result.rows[0]?.banner_url).toBe(`${base}${owner}/banner.png`);
  });
  it("allows removing a banner to restore the cover collage", async () => {
    await db.query("UPDATE public.profiles SET banner_url = NULL WHERE id = $1", [owner]);
    const result = await db.query<{ banner_url: null }>("SELECT banner_url FROM public.profiles WHERE id = $1", [owner]);
    expect(result.rows[0]?.banner_url).toBeNull();
  });
  it("rejects another creator's image, external images and traversing paths", async () => {
    for (const url of [`${base}22222222-2222-4222-8222-222222222222/banner.png`, "https://example.com/banner.png", `${base}${owner}/../other/banner.png`]) {
      await expect(db.query("UPDATE public.profiles SET banner_url = $1 WHERE id = $2", [url, owner])).rejects.toThrow("profiles_banner_own_image");
    }
  });
});