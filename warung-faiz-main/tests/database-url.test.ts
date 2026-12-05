import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDatabaseUrl } from "../lib/db";

test("normalizeDatabaseUrl percent-encodes reserved characters in passwords", () => {
  const input =
    "postgresql://postgres.ref:[/kmzwayw1aa]@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres";
  const output = normalizeDatabaseUrl(input);
  assert.equal(
    output,
    "postgresql://postgres.ref:%5B%2Fkmzwayw1aa%5D@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres"
  );
  assert.doesNotThrow(() => new URL(output));
});

test("normalizeDatabaseUrl keeps already encoded credentials and trims whitespace", () => {
  const input =
    "  postgresql://postgres.ref:p%40ss%2Fword@host.example:5432/postgres  ";
  const output = normalizeDatabaseUrl(input);
  assert.equal(output, "postgresql://postgres.ref:p%40ss%2Fword@host.example:5432/postgres");
  assert.doesNotThrow(() => new URL(output));
});

test("normalizeDatabaseUrl encodes reserved characters in usernames and passwords", () => {
  const input = "postgresql://user@name:p@ss/word@host.example:5432/postgres";
  const output = normalizeDatabaseUrl(input);
  assert.equal(output, "postgresql://user%40name:p%40ss%2Fword@host.example:5432/postgres");
  assert.doesNotThrow(() => new URL(output));
});

test("normalizeDatabaseUrl leaves non-URL connection inputs unchanged", () => {
  assert.equal(normalizeDatabaseUrl("not a url"), "not a url");
  assert.equal(normalizeDatabaseUrl(""), "");
});
