// 身份存储选择：默认 SQLite；配置 DATABASE_URL=postgres://... 时使用 PostgreSQL

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PostgresIdentity } from './postgres.js';
import { SqliteIdentity } from './sqlite.js';
import type { IdentityStore } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pgUrl = (process.env.DATABASE_URL ?? '').trim();
const sqlitePath =
  (process.env.SQLITE_PATH ?? '').trim() || path.resolve(__dirname, '../../../data/sgs.db');

export const dbKind: 'postgres' | 'sqlite' = /^postgres(ql)?:\/\//i.test(pgUrl) ? 'postgres' : 'sqlite';

export const identity: IdentityStore =
  dbKind === 'postgres' ? new PostgresIdentity(pgUrl) : new SqliteIdentity(sqlitePath);

export async function initIdentity(): Promise<void> {
  const attempts = dbKind === 'postgres' ? 20 : 1;
  for (let i = 0; i < attempts; i++) {
    try {
      await identity.init();
      console.log(`身份数据库: ${dbKind === 'postgres' ? 'PostgreSQL' : `SQLite (${sqlitePath})`}`);
      return;
    } catch (e) {
      if (i === attempts - 1) throw e;
      console.warn(`数据库未就绪（${(e as Error).message}），1 秒后重试…`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

export * from './types.js';
