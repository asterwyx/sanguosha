// PostgreSQL 身份存储（设置 DATABASE_URL=postgres://... 后启用）
// 用户名大小写不敏感（唯一索引 lower(username)）

import { Pool } from 'pg';
import { cleanDisplayName, cleanUsername, type IdentityStore, type Result, type User } from './types.js';

type Row = { username: string; display_name: string };

export class PostgresIdentity implements IdentityStore {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString, max: 5 });
    // 空闲连接出错时不要让进程直接崩掉
    this.pool.on('error', (e) => console.error('PostgreSQL 连接错误', e.message));
  }

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users (lower(username));
      CREATE TABLE IF NOT EXISTS devices (
        device_id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        updated_at BIGINT NOT NULL
      );
    `);
  }

  private async find(username: string): Promise<User | null> {
    const r = await this.pool.query<Row>(
      'SELECT username, display_name FROM users WHERE lower(username) = lower($1)',
      [username],
    );
    const row = r.rows[0];
    return row ? { id: row.username, name: row.display_name } : null;
  }

  private async bind(deviceId: string, username: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO devices (device_id, username, updated_at) VALUES ($1, $2, $3)
       ON CONFLICT (device_id) DO UPDATE SET username = EXCLUDED.username, updated_at = EXCLUDED.updated_at`,
      [deviceId, username, Date.now()],
    );
  }

  async resolveDevice(deviceId: string): Promise<User | null> {
    const r = await this.pool.query<Row>(
      `SELECT u.username, u.display_name
         FROM devices d JOIN users u ON lower(u.username) = lower(d.username)
        WHERE d.device_id = $1`,
      [deviceId],
    );
    const row = r.rows[0];
    return row ? { id: row.username, name: row.display_name } : null;
  }

  async login(deviceId: string, rawUsername: string): Promise<Result<{ user: User; created: boolean }>> {
    const username = cleanUsername(rawUsername);
    if (!username) return { ok: false, error: '用户名需要 2~24 位，只能使用文字、数字、下划线和短横线' };

    try {
      let user = await this.find(username);
      let created = false;
      if (!user) {
        const now = Date.now();
        const ins = await this.pool.query(
          'INSERT INTO users (username, display_name, created_at, updated_at) VALUES ($1, $1, $2, $2) ON CONFLICT DO NOTHING',
          [username, now],
        );
        created = (ins.rowCount ?? 0) > 0;
        user = await this.find(username);
        if (!user) return { ok: false, error: '创建用户失败，请重试' };
      }
      await this.bind(deviceId, user.id);
      return { ok: true, user, created };
    } catch (e) {
      console.error('PostgreSQL 登录失败', e);
      return { ok: false, error: '数据库连接失败，请稍后重试' };
    }
  }

  async logout(deviceId: string): Promise<void> {
    await this.pool.query('DELETE FROM devices WHERE device_id = $1', [deviceId]);
  }

  async renameUser(username: string, rawName: string): Promise<Result<{ user: User }>> {
    const name = cleanDisplayName(rawName);
    if (!name) return { ok: false, error: '展示名字需要 1~16 个字符' };
    try {
      const r = await this.pool.query<Row>(
        `UPDATE users SET display_name = $2, updated_at = $3
          WHERE lower(username) = lower($1)
          RETURNING username, display_name`,
        [username, name, Date.now()],
      );
      const row = r.rows[0];
      if (!row) return { ok: false, error: '用户不存在' };
      return { ok: true, user: { id: row.username, name: row.display_name } };
    } catch (e) {
      console.error('PostgreSQL 改名失败', e);
      return { ok: false, error: '数据库连接失败，请稍后重试' };
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
