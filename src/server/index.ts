// HTTP 静态资源 + WebSocket 入口

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import type { ClientMessage, ServerMessage, UserProfile } from '../shared/protocol.js';
import { handleClientMessage, type Conn } from './room.js';
import { DEVICE_ID_RE, identity, initIdentity, type User } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '../../public');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

const server = http.createServer((req, res) => {
  const url = req.url ?? '/';
  const pathname = decodeURIComponent(url.split('?')[0]) || '/';
  if (pathname === '/' || pathname === '/index.html') {
    serve(path.join(publicDir, 'index.html'), req, res);
    return;
  }
  if (pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('ok');
    return;
  }
  const file = path.join(publicDir, path.normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(publicDir)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  serve(file, req, res);
});

function serve(file: string, req: http.IncomingMessage, res: http.ServerResponse): void {
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('not found');
      return;
    }
    const headers: http.OutgoingHttpHeaders = {
      'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
      'accept-ranges': 'bytes',
    };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range) {
      const suffixLength = !range[1] && range[2] ? Number(range[2]) : 0;
      const start = suffixLength ? Math.max(0, data.length - suffixLength) : range[1] ? Number(range[1]) : 0;
      const end = suffixLength || !range[2] ? data.length - 1 : Math.min(Number(range[2]), data.length - 1);
      if (start > end || start >= data.length) {
        res.writeHead(416, { ...headers, 'content-range': `bytes */${data.length}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        ...headers,
        'content-range': `bytes ${start}-${end}/${data.length}`,
        'content-length': end - start + 1,
      });
      res.end(data.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, { ...headers, 'content-length': data.length });
    res.end(data);
  });
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 128 * 1024 });

let connSeq = 0;

function profileOf(user: User): UserProfile {
  return { id: user.id, name: user.name };
}

wss.on('connection', (ws) => {
  const conn: Conn = {
    id: `c${++connSeq}`,
    deviceId: '',
    userId: '',
    name: '',
    ws,
    alive: true,
  };

  const send = (msg: ServerMessage) => {
    if (!conn.alive) return;
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* ignore */
    }
  };

  ws.on('message', async (raw) => {
    try {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        send({ t: 'error', message: '消息格式错误' });
        return;
      }
    if (msg.t === 'hello') {
      if (conn.userId) return;
      const deviceId = String(msg.deviceId ?? '').trim();
      if (!DEVICE_ID_RE.test(deviceId)) {
        send({ t: 'error', message: '设备标识无效，请刷新页面' });
        return;
      }
      conn.deviceId = deviceId;
      try {
        const user = await identity.resolveDevice(deviceId);
        if (!user) {
          send({ t: 'loginRequired' });
          return;
        }
        conn.userId = user.id;
        conn.name = user.name;
        send({ t: 'welcome', user: profileOf(user) });
      } catch (e) {
        console.error('身份初始化失败', e);
        send({ t: 'error', message: '身份初始化失败，请刷新重试' });
      }
      return;
    }
    if (msg.t === 'login') {
      if (conn.userId || !conn.deviceId) return;
      const r = await identity.login(conn.deviceId, msg.username);
      if (!r.ok) {
        send({ t: 'error', message: r.error });
        return;
      }
      conn.userId = r.user.id;
      conn.name = r.user.name;
      send({ t: 'welcome', user: profileOf(r.user) });
      return;
    }
    if (!conn.userId) {
      send({ t: 'error', message: '请先登录' });
      return;
    }
    if (msg.t === 'logout') {
      conn.room?.detach(conn);
      conn.room = undefined;
      await identity.logout(conn.deviceId);
      conn.userId = '';
      conn.name = '';
      send({ t: 'loggedOut' });
      return;
    }
    if (msg.t === 'updateName') {
      const r = await identity.renameUser(conn.userId, msg.name);
      if (!r.ok) {
        send({ t: 'error', message: r.error });
        return;
      }
      conn.name = r.user.name;
      const profile = profileOf(r.user);
      send({ t: 'profile', user: profile });
      conn.room?.onProfileChanged(profile);
      return;
    }

    try {
      handleClientMessage(conn, msg);
    } catch (e) {
      console.error('handle error', e);
      send({ t: 'error', message: `操作失败：${(e as Error).message}` });
    }
    } catch (e) {
      console.error('消息处理失败', e);
      send({ t: 'error', message: '操作失败，请重试' });
    }
  });

  ws.on('close', () => {
    conn.alive = false;
    conn.room?.detach(conn);
  });

  ws.on('error', () => {
    conn.alive = false;
  });
});

const port = Number(process.env.PORT ?? 3100);

await initIdentity();

server.listen(port, '0.0.0.0', () => {
  const publicUrl = (process.env.PUBLIC_URL ?? '').trim();
  const entries: { name: string; ip: string }[] = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family === 'IPv4' && !ni.internal) entries.push({ name, ip: ni.address });
    }
  }
  const physical = entries.filter((e) => /^(en|eth|wlan|wl)/i.test(e.name));
  const virtual = entries.filter((e) => !physical.includes(e));

  console.log(`\n三国杀服务已启动`);
  console.log(`  本机:     http://localhost:${port}`);
  if (publicUrl) {
    console.log(`  地址:     ${publicUrl}`);
  } else if (physical.length > 0) {
    console.log(`  局域网（推荐，发给朋友）:`);
    for (const e of physical) console.log(`    http://${e.ip}:${port}   [${e.name}]`);
    if (virtual.length > 0) {
      console.log(`  其它网卡（VPN / 容器 / 虚拟网卡，一般不用）:`);
      for (const e of virtual) console.log(`    http://${e.ip}:${port}   [${e.name}]`);
    }
  } else {
    console.log(`  没找到物理网卡地址，请确认已连上局域网。`);
  }
  console.log(`\n  朋友打开地址后输入用户名即可加入。\n`);
});
