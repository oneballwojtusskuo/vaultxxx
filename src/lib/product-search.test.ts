import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
const sql = readFileSync(new URL('./product-search.sql', import.meta.url), 'utf8');
let db: PGlite;
beforeAll(async () => {
  db = new PGlite({ extensions: { pg_trgm } });
  await db.exec(`CREATE EXTENSION pg_trgm;
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE FUNCTION public.pl_norm(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT translate(lower($1),'ąćęłńóśźż','acelnoszz') $$;
    CREATE TYPE product_status AS ENUM ('published','archived');
    CREATE TABLE categories(id uuid, name text, icon text, slug text);
    CREATE TABLE reviews(seller_id uuid,rating numeric);
    CREATE TABLE products(id uuid,title text,price numeric,currency text,preview_url text,is_tradable boolean,downloads_count integer,seller_id uuid,custom_category text,category_id uuid,created_at timestamptz,tags text[],description text,status product_status);
    INSERT INTO categories VALUES ('00000000-0000-0000-0000-000000000001','E-booki',NULL,'ebooki');
    INSERT INTO products(id,title,price,currency,is_tradable,downloads_count,seller_id,category_id,created_at,tags,description,status) VALUES
    ('00000000-0000-0000-0000-000000000001','Wielka Księga Kolorowanek',20,'PLN',true,4,'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-12-01','{}','Roblox PDF','published'),
    ('00000000-0000-0000-0000-000000000002','Kolorowanka emocji',40,'PLN',false,0,'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-12-02','{}','','published'),
    ('00000000-0000-0000-0000-000000000003','Matura z angielskiego',0,'PLN',false,10,'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-12-03','{gramatyka}','Materiały do nauki','published'),
    ('00000000-0000-0000-0000-000000000004','Kolorowanka tajna',1,'PLN',true,100,'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','2026-12-04','{}','','archived');
    INSERT INTO reviews VALUES ('00000000-0000-0000-0000-000000000001',4);`);
  await db.exec(sql);
}, 30000);
afterAll(async () => { await db?.close(); });
async function search(q: string, cat: string | null = null, min: number | null = null, max: number | null = null, sort = 'relevance', rating: number | null = null, free = false, tradable = false, downloads: number | null = null) {
 return (await db.query<{title:string;price:number}>(`SELECT title,price FROM search_products($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[q,cat,min,max,sort,rating,free,tradable,downloads])).rows;
}
describe('Polish product search', () => {
 it('finds the book of colouring pages for kolorowanka and ranks exact words first', async () => {
  expect((await search('kolorowanka')).map(p=>p.title)).toEqual(['Kolorowanka emocji','Wielka Księga Kolorowanek']);
 });
 it.each(['kolorowanki','kolorowanek','kolorowankami'])('recognizes inflection %s', async q => {
  expect((await search(q)).map(p=>p.title)).toContain('Wielka Księga Kolorowanek');
 });
 it('matches Polish diacritics, related endings and reversed word order', async () => {
  expect((await search('ANGIELSKI maturze')).map(p=>p.title)).toEqual(['Matura z angielskiego']);
  expect((await search('ksiega kolorowanka')).map(p=>p.title)).toEqual(['Wielka Księga Kolorowanek']);
 });
 it('tolerates a small typo within an individual word', async () => {
  expect((await search('kolorownka')).map(p=>p.title)).toContain('Kolorowanka emocji');
  expect((await search('kolorownka')).map(p=>p.title)).toContain('Wielka Księga Kolorowanek');
 });
 it('requires all meaningful words and does not match unrelated or tiny fragments', async () => {
  expect(await search('kolorowanka angielski')).toEqual([]);
  expect(await search('xyzxyz')).toEqual([]);
  expect(await search('ko')).toEqual([]);
  expect((await db.query<{score:number}>("SELECT product_search_word_score('kolorowe przynęty','kolorownka') AS score")).rows[0]?.score).toBe(0);
 });
 it('ignores punctuation and connecting words',async () => {
  expect((await search('matura, z angielskiego!')).map(p=>p.title)).toEqual(['Matura z angielskiego']);
 });
 it('preserves category filtering', async () => {
  expect(await search('kolorowanka','inne')).toEqual([]);
 });
 it('preserves price boundaries and explicit price sorting', async () => {
  expect((await search('kolorowanka',null,20,20)).map(p=>p.title)).toEqual(['Wielka Księga Kolorowanek']);
  expect((await search('kolorowanka',null,null,null,'price_asc')).map(p=>p.price)).toEqual(['20','40']);
  expect((await search('kolorowanka',null,null,null,'price_desc')).map(p=>p.price)).toEqual(['40','20']);
 });
 it('preserves free, exchange, download and seller-rating filters',async () => {
  expect(await search('kolorowanka',null,null,null,'relevance',null,true)).toEqual([]);
  expect((await search('kolorowanka',null,null,null,'relevance',null,false,true,4)).map(p=>p.title)).toEqual(['Wielka Księga Kolorowanek']);
  expect(await search('kolorowanka',null,null,null,'relevance',5)).toEqual([]);
 });
 it('keeps archived listings hidden and returns the catalogue on clear',async () => {
  expect((await search('')).map(p=>p.title)).toHaveLength(3);
 });
});
