import fs from "node:fs";
import path from "node:path";

/**
 * Lapisan database tunggal.
 *
 * - Mode lokal   : PGlite (PostgreSQL tertanam) di .data/pglite → tanpa kredensial.
 * - Mode Supabase: PostgreSQL Supabase via DATABASE_URL (driver `postgres`).
 *
 * Semua query memakai placeholder $1, $2, ... agar SQL yang sama dapat diuji
 * secara lokal dan dijalankan pada PostgreSQL Supabase.
 */

export type DbMode = "local" | "supabase";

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

/**
 * Supabase database passwords can contain characters that are reserved in URLs.
 * Normalize common unencoded PostgreSQL connection strings before handing them
 * to `postgres`, without ever logging the secret.
 */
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

async function createLocalState(): Promise<SqlState> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dataDir, { recursive: true });

  const pg = await PGlite.create({ dataDir });
  await pg.waitReady;

  const client: SqlClient = {
    async query<T>(text: string, params: readonly unknown[] = []): Promise<T[]> {
      const result = await pg.query(text, [...params]);
      return (result.rows ?? []).map((row) => camelize<T>(row));
    },
    async execute(text: string): Promise<void> {
      await pg.exec(text);
    },
  };

  const transaction: TransactionRunner = (fn) =>
    pg.transaction(async (tx) => {
      const scoped: SqlClient = {
        async query<R>(text: string, params: readonly unknown[] = []) {
          const result = await tx.query(text, [...params]);
          return (result.rows ?? []).map((row) => camelize<R>(row));
        },
        async execute(text: string) {
          await tx.exec(text);
        },
      };
      return fn(scoped);
    });

  const state: SqlState = {
    mode: "local",
    client,
    transaction,
    ready: Promise.resolve(),
  };

  state.ready = (async () => {
    const schema = await readSchema();
    await pg.exec(schema);
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(client, true);
  })();

  await state.ready;
  return state;
}

async function createSupabaseState(): Promise<SqlState> {
  const connectionString = normalizeDatabaseUrl(
    process.env.DATABASE_URL as string
  );
  const postgres = (await import("postgres")).default;
  const sql = postgres(connectionString, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 3),
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false,
    ssl:
      process.env.DATABASE_SSL === "disable"
        ? false
        : process.env.NODE_ENV === "production"
          ? "require"
          : false,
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

  const useSupabase = Boolean(process.env.DATABASE_URL);
  const state = useSupabase
    ? await createSupabaseState()
    : await createLocalState();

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
