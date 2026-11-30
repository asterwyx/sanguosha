// SQLite 身份存储（默认）
// 用户名大小写不敏感（COLLATE NOCASE）

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { cleanDisplayName, cleanUsername, type IdentityStore, type Result, type User } from './types.js';

export class SqliteIdentity implements IdentityStore {
  private db: DatabaseSync;

  constructor(file: string) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
  }

  async init(): Promise<void> {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS users (
        username TEXT COLLATE NOCASE PRIMARY KEY,
        display_name TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS devices (
        device_id TEXT PRIMARY KEY,
        username TEXT COLLATE NOCASE NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  }

  private find(username: string): User | null {
    const row = this.db.prepare('SELECT username, display_name FROM users WHERE username = ?').get(username) as
      | { username: string; display_name: string }
      | undefined;
    return row ? { id: row.username, name: row.display_name } : null;
  }

  private bind(deviceId: string, username: string): void {
    this.db
      .prepare(
        `INSERT INTO devices (device_id, username, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(device_id) DO UPDATE SET username = excluded.username, updated_at = excluded.updated_at`,
      )
      .run(deviceId, username, Date.now());
  }

  async resolveDevice(deviceId: string): Promise<User | null> {
    const row = this.db
      .prepare(
        `SELECT u.username, u.display_name
           FROM devices d JOIN users u ON u.username = d.username
          WHERE d.device_id = ?`,
      )
      .get(deviceId) as { username: string; display_name: string } | undefined;
    return row ? { id: row.username, name: row.display_name } : null;
  }

  async login(deviceId: string, rawUsername: string): Promise<Result<{ user: User; created: boolean }>> {
    const username = cleanUsername(rawUsername);
    if (!username) return { ok: false, error: '用户名需要 2~24 位，只能使用文字、数字、下划线和短横线' };

    let user = this.find(username);
    let created = false;
    if (!user) {
      const now = Date.now();
      try {
        const info = this.db
          .prepare('INSERT INTO users (username, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)')
          .run(username, username, now, now);
        created = Number(info.changes) > 0;
      } catch {
        // 并发注册同名用户：下面直接读取
      }
      user = this.find(username);
      if (!user) return { ok: false, error: '创建用户失败，请重试' };
    }
    this.bind(deviceId, user.id);
    return { ok: true, user, created };
  }

  async logout(deviceId: string): Promise<void> {
    this.db.prepare('DELETE FROM devices WHERE device_id = ?').run(deviceId);
  }

  async renameUser(username: string, rawName: string): Promise<Result<{ user: User }>> {
    const name = cleanDisplayName(rawName);
    if (!name) return { ok: false, error: '展示名字需要 1~16 个字符' };
    const user = this.find(username);
    if (!user) return { ok: false, error: '用户不存在' };
    this.db.prepare('UPDATE users SET display_name = ?, updated_at = ? WHERE username = ?').run(name, Date.now(), username);
    return { ok: true, user: { id: user.id, name } };
  }
}
