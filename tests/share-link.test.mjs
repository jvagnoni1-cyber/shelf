import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("the shelf link answers only when it is on, and never with private columns", async () => {
  const sql = await read("supabase/share-link.sql");
  assert.match(sql, /share_link boolean not null default false/);
  assert.match(sql, /and p\.share_link;/);
  const body = sql.slice(sql.indexOf("select jsonb_build_object("), sql.indexOf("$$;"));
  for (const column of ["price", "worth", "condition", "grade", "source", "bought_on", "notes", "poster_choices", "email", "show_worth"]) {
    assert.doesNotMatch(body, new RegExp(`\\b${column}\\b`), column);
  }
  assert.doesNotMatch(sql, /grant select/i, "visitors get the function, never a table");
  assert.ok((await read("supabase/schema.sql")).includes(sql.trim()), "a fresh database gets it too");
});

test("everything else works before the database has the new column", async () => {
  const client = await read("lib/cloud-client.ts");
  assert.doesNotMatch(client.match(/const PROFILE_COLUMNS = .*/)[0], /share_link/);
  assert.match(client, /42703/);
});
