import fs from "node:fs";
import path from "node:path";

/**
 * Lapisan database tunggal — hanya Supabase/PostgreSQL.
 * DATABASE_URL wajib diisi di environment variables Vercel.
 */

export type DbMode = "supabase";

export interface SqlClient {
  query<T = Record<string, unknown>>(
    text: string,
    params?: readonly unknown[]
  ): Promise<T[]>;
  execute(text: string): Promise<void>;
}

type TransactionRunner = <T>(fn: (tx: SqlClient) => Promise<T>) => Promise<T>;

interface SqlState {
  mode: DbMode;
  client: SqlClient;
  transaction: TransactionRunner;
  ready: Promise<void>;
}

declare global {
  // eslint-disable-next-line no-var
  var __warungFaizDb: SqlState | undefined;
  // eslint-disable-next-line no-var
  var __warungFaizDbPromise: Promise<SqlState> | undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function encodeCredential(value: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(value));
  } catch {
    return encodeURIComponent(value);
  }
}

export function normalizeDatabaseUrl(connectionString: string): string {
  const trimmed = connectionString.trim();
  if (!trimmed) return trimmed;

  const schemeMatch = /^([a-zA-Z][a-zA-Z\d+.-]*:\/\/)/.exec(trimmed);
  if (!schemeMatch) return trimmed;

  const scheme = schemeMatch[1];
  const rest = trimmed.slice(scheme.length);
  const at = rest.lastIndexOf("@");
  if (at < 0) return trimmed;

  const beforeAt = rest.slice(0, at);
  const afterAt = rest.slice(at + 1);
  const colon = beforeAt.indexOf(":");
  const username = colon === -1 ? beforeAt : beforeAt.slice(0, colon);
  const password = colon === -1 ? null : beforeAt.slice(colon + 1);
  const encodedUsername = encodeCredential(username);
  const encodedPassword =
    password === null ? "" : `:${encodeCredential(password)}`;

  return `${scheme}${encodedUsername}${encodedPassword}@${afterAt}`;
}

function camelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

export function camelize<T>(value: unknown): T {
  if (value instanceof Date) return value.toISOString() as T;
  if (Array.isArray(value)) return value.map((item) => camelize(item)) as T;
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[camelKey(key)] = camelize(item);
    }
    return result as T;
  }
  return value as T;
}

async function readSchema(): Promise<string> {
  const file = path.join(
    process.cwd(),
    "supabase",
    "migrations",
    "0001_schema.sql"
  );
  return fs.promises.readFile(file, "utf8");
}

async function createSupabaseState(): Promise<SqlState> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL tidak ditemukan. Isi variabel ini di Vercel Environment Variables."
    );
  }

  const connectionString = normalizeDatabaseUrl(databaseUrl);
  const postgres = (await import("postgres")).default;
  const sql = postgres(connectionString, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 3),
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false,
    ssl: process.env.DATABASE_SSL === "disable" ? false : "require",
    onnotice: () => {},
  });

  const client: SqlClient = {
    async query<T>(text: string, params: readonly unknown[] = []): Promise<T[]> {
      const result = await sql.unsafe(text, params as never[]);
      return (result as unknown as Record<string, unknown>[]).map((row) =>
        camelize<T>(row)
      );
    },
    async execute(text: string): Promise<void> {
      await sql.unsafe(text);
    },
  };

  const transaction: TransactionRunner = <T,>(
    fn: (tx: SqlClient) => Promise<T>
  ) =>
    sql.begin(async (tx) => {
      const scoped: SqlClient = {
        async query<R>(text: string, params: readonly unknown[] = []) {
          const result = await tx.unsafe(text, params as never[]);
          return (result as unknown as Record<string, unknown>[]).map((row) =>
            camelize<R>(row)
          );
        },
        async execute(text: string) {
          await tx.unsafe(text);
        },
      };
      return fn(scoped);
    }) as Promise<T>;

  const state: SqlState = {
    mode: "supabase",
    client,
    transaction,
    ready: Promise.resolve(),
  };

  state.ready = (async () => {
    if (process.env.AUTO_MIGRATE === "true") {
      const schema = await readSchema();
      await sql.unsafe(schema);
    }
    if (process.env.SEED_DEMO === "true") {
      const { seedIfEmpty } = await import("./seed");
      await seedIfEmpty(client, false);
    }
  })();

  await state.ready;
  return state;
}

export async function getDbState(): Promise<SqlState> {
  if (globalThis.__warungFaizDb) {
    await globalThis.__warungFaizDb.ready;
    return globalThis.__warungFaizDb;
  }

  if (!globalThis.__warungFaizDbPromise) {
    const initialization = createSupabaseState();
    globalThis.__warungFaizDbPromise = initialization;
    initialization.catch(() => {
      if (globalThis.__warungFaizDbPromise === initialization) {
        delete globalThis.__warungFaizDbPromise;
      }
    });
  }

  const state = await globalThis.__warungFaizDbPromise;
  globalThis.__warungFaizDb = state;
  return state;
}

export async function getSql(): Promise<SqlClient> {
  const state = await getDbState();
  return state.client;
}

export async function getDbMode(): Promise<DbMode> {
  const state = await getDbState();
  return state.mode;
}

export async function withTransaction<T>(
  fn: (tx: SqlClient) => Promise<T>
): Promise<T> {
  const state = await getDbState();
  return state.transaction(fn);
}
