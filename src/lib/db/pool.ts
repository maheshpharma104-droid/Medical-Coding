import { Pool, types, type PoolClient } from "pg";
import { appDatabaseUrl } from "./url";

/**
 * Data-access layer. The application pool connects as the least-privileged
 * role `medcodeiq_app`, which is subject to row-level security. Every query
 * runs inside `withContext`, which sets the tenant/user for that transaction only.
 */

// DATE columns are calendar dates: keep them as YYYY-MM-DD strings, never shift by time zone.
types.setTypeParser(1082, (v: string) => v);

declare global {
  // eslint-disable-next-line no-var
  var __medcodeiqPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__medcodeiqPool) {
    const connectionString = appDatabaseUrl();
    globalThis.__medcodeiqPool = new Pool({ connectionString, max: Number(process.env.DB_POOL_MAX ?? 10) });
  }
  return globalThis.__medcodeiqPool;
}

export interface DbContext {
  userId: string | null;
  institutionId: string | null;
  isPlatformAdmin?: boolean;
  /** Set only after the caller has verified the `answers.view` permission. */
  answerAccess?: boolean;
}

export const ANONYMOUS: DbContext = { userId: null, institutionId: null };

export async function withContext<T>(ctx: DbContext, fn: (c: PoolClient) => Promise<T>, pool: Pool = getPool()): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(
      `select set_config('app.user_id', $1, true), set_config('app.institution_id', $2, true),
              set_config('app.is_platform_admin', $3, true), set_config('app.answer_access', $4, true)`,
      [ctx.userId ?? "", ctx.institutionId ?? "", ctx.isPlatformAdmin ? "on" : "", ctx.answerAccess ? "on" : ""],
    );
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function recordAudit(
  c: PoolClient,
  e: { institutionId: string | null; actorId: string | null; action: string; entityType?: string; entityId?: string; before?: unknown; after?: unknown; ip?: string | null },
) {
  await c.query(
    `insert into audit_trail(institution_id, actor_id, action, entity_type, entity_id, before_data, after_data, ip)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [e.institutionId, e.actorId, e.action, e.entityType ?? null, e.entityId ?? null,
     e.before === undefined ? null : JSON.stringify(e.before), e.after === undefined ? null : JSON.stringify(e.after), e.ip ?? null],
  );
}
