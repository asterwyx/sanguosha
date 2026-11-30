// 身份存储的公共类型与校验

export interface User {
  /** 用户名（唯一ID、登录名） */
  id: string;
  /** 展示名字 */
  name: string;
}

export type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

export interface IdentityStore {
  init(): Promise<void>;
  resolveDevice(deviceId: string): Promise<User | null>;
  login(deviceId: string, username: string): Promise<Result<{ user: User; created: boolean }>>;
  logout(deviceId: string): Promise<void>;
  renameUser(username: string, name: string): Promise<Result<{ user: User }>>;
  close?(): Promise<void>;
}

export const DEVICE_ID_RE = /^[A-Za-z0-9_-]{6,64}$/;
const USERNAME_RE = /^[\p{L}\p{N}_-]{2,24}$/u;

export function cleanUsername(raw: string): string | null {
  const name = String(raw ?? '').trim();
  return USERNAME_RE.test(name) ? name : null;
}

export function cleanDisplayName(raw: string): string | null {
  const name = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  if (name.length < 1 || name.length > 16) return null;
  return name;
}
