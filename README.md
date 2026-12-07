# 三国杀

局域网联机 · 标准包身份场

一个开箱即用的多人三国杀：服务端权威、浏览器直接开玩，5~8 人身份场，标准包 108 张牌与 25 名武将。

- **浏览器直接玩**：同一局域网打开 `http://房主IP:3100` 即可，不用装客户端。
- **用户名登录，无需密码**：第一次在新设备上输入用户名，之后设备自动记住；展示名可以在设置里改。
- **房间邀请直链**：房间页一键复制邀请链接，朋友打开即自动进房。
- **一键人机 5 人局**：打开 `/?ai=5` 直接创建「你 + 4 个电脑」并开局。
- **服务端裁判**：规则、判定、结算都在服务端完成；手牌等隐藏信息不会下发。
- **断线可重连**：同一设备/账号重新进入会回到原来的座位。
- **数据库可选**：默认 SQLite，配置 `DATABASE_URL` 即使用 PostgreSQL。
- **可 Docker 部署**：附带 Dockerfile 与 Compose 配置。

![首页](screenshots/home.png)

![对局界面](screenshots/04-table.png)

![标准包牌面](screenshots/05-cards.png)

## 快速开始

```bash
npm install
npm start
```

启动后终端会打印本机与局域网地址，例如：

```
三国杀服务已启动
  本机:     http://localhost:3100
  局域网（推荐，发给朋友）:
    http://192.168.1.23:3100   [enp3s0]
```

打开页面：

1. **首次访问**会要求输入用户名（2~24 位文字/数字/下划线/短横线）。用户名就是唯一ID；已存在则直接登录，不存在则自动注册。
2. 进入后可以创建房间（5~8 人）或输入房间号加入。
3. 房主把「邀请链接」发给朋友；人齐后点开始。

> 端口用 `PORT=8080 npm start` 修改，默认 3100。
> 若 npm 配置了 `omit=dev`，`npm install` 不装开发依赖也不影响运行（运行时依赖：`ws`、`tsx`、`pg`）。

## 账号与设备

- **用户名**：唯一ID、登录名，也是房间里的玩家标识。大小写不敏感；不能包含空格。
- **展示名字**：默认等于用户名，进入设置可以修改。修改后房间、牌桌上的名字会同步更新。
- **设备ID**：浏览器首次访问时生成，保存在 localStorage 与 cookie 中。服务端把设备ID绑定到用户名：
  - 同一设备下次访问直接进入绑定的用户，不再询问用户名。
  - 设置 → **退出登录**：只解除本设备与用户名的绑定，用户数据保留。之后再输入同一个用户名即可回到原账号。
- 没有密码。任何知道用户名的人都能在另一台设备上以该用户名登录（适合朋友局；不适合公开竞技）。

## 邀请直链

- 房间创建后，大厅会显示形如 `https://你的域名/?room=ABCD` 的邀请链接，顶栏也有「邀请」按钮。
- 朋友打开链接：如果没登录会先登录，然后**自动加入该房间**；加入成功后地址栏会自动去掉 `?room=`。
- 链接使用当前浏览器地址生成，所以走 `sgs.asterwyx.top` 反代时复制出来的就是 `https://sgs.asterwyx.top/?room=ABCD`。

## 人机 5 人局

打开：

```
https://sgs.asterwyx.top/?ai=5
```

或者首页点「人机 5 人局（你 + 4 个电脑）」。

- 不会预先开好房间等你；打开链接后会**当场创建房间、填入 4 个电脑、直接开局**。
- 电脑只做合法动作，随机选牌/选目标，属于简易 AI，适合单人试玩和验收流程。
- 人机房同样走动画回执：电脑的动作也要等你看完动画才会继续，不会抢进度。

## 数据库

默认使用 SQLite：

```
data/sgs.db        # 自动创建；可用 SQLITE_PATH 指定
```

使用 PostgreSQL：

```bash
DATABASE_URL=postgres://sgs:sgs@127.0.0.1:5432/sgs npm start
```

- 只要 `DATABASE_URL` 以 `postgres://` 或 `postgresql://` 开头就切到 PostgreSQL，否则用 SQLite。
- 启动时自动建表（`users`、`devices`），不需要手动迁移。
- 用户名在两种数据库里都是大小写不敏感的。
- 迁移/备份：SQLite 备份 `sgs.db` 文件；PostgreSQL 用常规的 `pg_dump`。

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3100` | 监听端口 |
| `SQLITE_PATH` | `data/sgs.db` | SQLite 文件路径 |
| `DATABASE_URL` | 空 | PostgreSQL 连接串；设置后覆盖 SQLite |
| `PUBLIC_URL` | 空 | 只用于启动日志展示；邀请链接由浏览器地址生成 |

## Docker 部署

仓库包含 `Dockerfile`、`.dockerignore`、`docker-compose.yml`（SQLite）和 `docker-compose.pg.yml`（PostgreSQL）。

### 使用已发布镜像（GHCR）

`main` 分支和 `v*` 标签会由 GitHub Actions 构建并推送到 `ghcr.io/asterwyx/sanguosha`（`linux/amd64`），不需要本地构建：

```bash
docker pull ghcr.io/asterwyx/sanguosha:latest
docker run -d --name sanguosha -p 3100:3100 \
  -v sgs-data:/data -e SQLITE_PATH=/data/sgs.db \
  --restart unless-stopped ghcr.io/asterwyx/sanguosha:latest
```

标签：`latest`（默认分支）、`main`、`v1.2.3` / `1.2`（打 tag 时）、`sha-<短哈希>`。
包默认是私有的，需要公开拉取时到 GitHub 的 package 设置里把可见性改成 public；否则先 `docker login ghcr.io`。

### 本地构建

SQLite（默认）：

```bash
docker compose up -d --build
# 或不用 compose：
docker build -t sanguosha-lan .
docker run -d --name sanguosha -p 3100:3100 \
  -v sgs-data:/data -e SQLITE_PATH=/data/sgs.db \
  --restart unless-stopped sanguosha-lan
```

PostgreSQL：

```bash
docker compose -f docker-compose.pg.yml up -d --build
```

- 容器以 `node` 用户运行，SQLite 数据在命名卷 `sgs-data` 的 `/data` 下。
- 健康检查：`GET /healthz`。
- 想改对外地址只影响启动日志，可设置 `PUBLIC_URL=https://sgs.asterwyx.top`。
- 镜像构建/推送由 `.github/workflows/docker.yml` 负责：push 到 `main`、打 `v*` 标签或手动触发。

### k3s 集群部署

`deploy/sgs.yaml` 是集群里的完整清单：Namespace、PVC（`storageClass: appdata`，`/data`）、
Deployment（单副本 `Recreate`）、ClusterIP Service（80 → 3100）和 Traefik Ingress
（`sgs.asterwyx.top`，cert-manager 签证书，探针走 `/healthz`），与集群里其它服务的部署方式一致。

```bash
kubectl apply -f deploy/sgs.yaml
# 发布新镜像后重启（:latest 每次启动都会重新拉取）
kubectl rollout restart deployment/sanguosha -n sgs
```

## 反向代理（Nginx 示例）

游戏需要同时代理 HTTP 和 WebSocket（`/ws`）：

```nginx
server {
    listen 443 ssl http2;
    server_name sgs.asterwyx.top;

    # ssl_certificate ...;
    # ssl_certificate_key ...;

    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /ws {
        proxy_pass http://127.0.0.1:3100;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

页面在 HTTPS 下会自动使用 `wss://`；静态资源使用相对路径；邀请链接自动使用当前域名。若 `/ws` 没有转发 Upgrade，会表现为能打开页面但一直连不上。

## 已实现内容

### 流程

- 身份场 5/6/7/8 人：主公、忠臣、反贼、内奸；主公体力上限 +1，主公先手。
- 选将：每人 3 选 1；身份随机，主公身份公开。
- 回合阶段：开始 → 判定 → 摸牌 → 出牌 → 弃牌 → 结束。
- 弃牌阶段手牌上限 = 当前体力。
- 结算：主公阵亡（内奸独存则内奸胜）、反贼与内奸全灭则主忠胜；击杀反贼摸三张、主公误杀忠臣弃全部牌。
- 濒死求桃、无懈可击连锁、判定牌替换、装备替换与距离计算。

### 界面与节奏

- 原版卡牌式牌面：左上花色点数、右侧竖排牌名、中央中式插画、底部牌型与装备属性；标准包每张牌都有独立插画（同系装备用配色区分），所有美术资源随项目本地提供。
- 牌面插画为本项目新生成的原创素材（AI 生成后在本地裁切处理），没有提取或复用官方游戏原画。
- 出牌音效按牌面内容区分：杀、闪、桃、决斗、过河拆桥、顺手牵羊、万箭齐发、南蛮入侵、桃园结义、五谷丰登、无中生有、无懈可击、闪电、乐不思蜀各有一段音效，武器、防具、坐骑也各有独立声音；摸牌、伤害、回复、技能与回合另有提示音。可在「设置」中开关、试听并调整音量，浏览器首次点击后才会播放。
- 中央动作台：大牌面 + 使用者 + 目标；出杀或锦囊时从使用者座位拉出箭头，目标座位亮起光环。
- 判定直接亮出判定牌和原因；伤害/回复显示大号数字、座位红光/绿光和体力变化；弃牌/获得直接展示牌面。
- 交互按钮在**屏幕正中央**，手牌在底部；没有战报、聊天或动作历史面板。
- 手机、平板、桌面都使用**环形棋盘**：座位和手牌按屏幕尺寸缩放；平板竖屏的操作面板会自动收窄避开左右座位。
- 没有“跳过动画”或播放速度选项：动画就是行动本身。客户端播完当前动作后回执，服务端才继续下一步；机器人也要等你的动画播完才能行动。
- 轮到你操作时，动作台会显示本次操作的剩余倒计时；超时按默认应答继续，避免整局卡死。
- 设置里可以关闭倒计时：关闭后不再显示剩余时间，你的操作也不会因超时被自动跳过。

### 官方原画（本地可选）

仓库不提交官方卡牌原画。若你持有官方素材授权，可在本地放置：

- `public/assets/art/official/card/`：全部卡牌手牌图（标准包 + 军争等扩展，约 93×130）。
- `public/assets/art/official/big/`：中央大牌图（约 200×281）。
- `public/assets/art/official/general/`：完整武将牌（约 200×290）。
- `public/assets/art/official/general-avatar/`：武将头像（约 276×233）。
- `public/assets/art/official/manifest.json`：客户端可直接使用的牌名/武将名清单。
- `public/assets/art/official/catalog.json`：QSanguosha 原始键名到中文名、文件名的映射，便于后续接入军争包。

当前客户端已接入标准包牌面与武将头像；扩展卡牌和完整武将牌已就位，后续扩展可直接使用。官方图缺失时自动回退到原创插画；该目录已加入 `.gitignore`。

### 牌（标准包 108 张）

基本牌 53：杀 30、闪 15、桃 8。
锦囊 36：决斗、过河拆桥、顺手牵羊、万箭齐发、南蛮入侵、桃园结义、五谷丰登、无中生有、借刀杀人、无懈可击、闪电、乐不思蜀。
装备 19：诸葛连弩、寒冰剑、青釭剑、雌雄双股剑、青龙偃月刀、丈八蛇矛、贯石斧、方天画戟、麒麟弓、八卦阵、仁王盾、的卢/绝影/爪黄飞电、赤兔/大宛/紫骍。

装备特效（攻击范围、连弩无限杀、青釭无视防具、雌雄弃牌或摸牌、青龙追杀、贯石斧强命、方天多目标、麒麟弓拆坐骑、寒冰剑免伤拆牌、八卦判定闪、仁王盾黑杀无效）均已接入。

### 武将（25 名，标准包）

| 势力 | 武将 | 技能 |
| --- | --- | --- |
| 魏 | 曹操 | 奸雄、护驾（主公技） |
| 魏 | 司马懿 | 反馈、鬼才 |
| 魏 | 夏侯惇 | 刚烈 |
| 魏 | 张辽 | 突袭 |
| 魏 | 许褚 | 裸衣 |
| 魏 | 郭嘉 | 天妒、遗计 |
| 魏 | 甄姬 | 倾国、洛神 |
| 蜀 | 刘备 | 仁德、激将（主公技） |
| 蜀 | 关羽 | 武圣 |
| 蜀 | 张飞 | 咆哮 |
| 蜀 | 诸葛亮 | 观星、空城 |
| 蜀 | 赵云 | 龙胆 |
| 蜀 | 马超 | 马术、铁骑 |
| 蜀 | 黄月英 | 集智、奇才 |
| 吴 | 孙权 | 制衡、救援（主公技） |
| 吴 | 甘宁 | 奇袭 |
| 吴 | 吕蒙 | 克己 |
| 吴 | 黄盖 | 苦肉 |
| 吴 | 周瑜 | 英姿、反间 |
| 吴 | 大乔 | 国色、流离 |
| 吴 | 陆逊 | 谦逊、连营 |
| 吴 | 孙尚香 | 结姻、枭姬 |
| 群 | 华佗 | 急救、青囊 |
| 群 | 吕布 | 无双 |
| 群 | 貂蝉 | 离间、闭月 |

## 操作

- 出牌：点手牌 → 若有多种用法（如「使用」/「武圣：当杀使用」）先选用法 → 点座位选目标 → 确定。
- 响应（闪/杀/桃/无懈）：点击手牌里高亮的牌，或使用「八卦阵」「护驾」「激将」「丈八蛇矛」等按钮。
- 选牌类提示（弃牌、制衡、五谷、顺手等）：在手牌或弹层中选择，然后确定。
- 设置：首页/大厅/对局顶栏都有「设置」，可改展示名、开关操作倒计时或退出登录。

## 项目结构

```
src/
  shared/             共享类型、牌表、武将表、协议
    types.ts
    cards.ts          108 张牌的数据
    heroes.ts         25 名武将
    protocol.ts       客户端 <-> 服务端消息与请求结构
  server/
    game.ts           规则引擎（回合、牌、技能、伤害、判定、胜负）
    room.ts           房间、选将、请求下发、超时与断线、动画回执
    index.ts          HTTP 静态资源 + WebSocket + 登录/资料
    db.ts             身份存储统一出口
    identity/
      types.ts        用户、结果、校验
      sqlite.ts       SQLite 实现（node:sqlite）
      postgres.ts     PostgreSQL 实现（pg）
      index.ts        按环境变量选择数据库
  client/
    main.ts           浏览器端（原生 TS + DOM，无框架）
public/
  index.html
  style.css
  bundle.js           esbuild 打包产物（已提交，开箱即用）
tests/
  auto.ts             随机合法应答（模拟/联机自测共用）
  sim.ts              无界面整局模拟
  invariants.ts       牌张不重复/不丢失检查
  lan.ts              WebSocket 端到端自测
tools/                开发期截图/验收脚本
Dockerfile
docker-compose.yml    SQLite 部署
docker-compose.pg.yml PostgreSQL 部署
```

## 开发

```bash
npm run dev          # 打包客户端 + 监听服务端改动
npm run typecheck    # tsc 类型检查
npm run build:client # 修改客户端后重新打包
npm run sim 50       # 跑 50 局随机对局，检查引擎异常/死循环
npx tsx tests/invariants.ts 40   # 校验牌不会重复/丢失
```

> 若 `npm install` 默认跳过了 devDependencies（npm 配置 `omit=dev`），做客户端打包前先
> `npm install --include=dev`。运行游戏本身不需要 devDependencies。

联机端到端自测（需要先启动服务）：

```bash
PORT=3111 npm start
URL=ws://localhost:3111/ws N=5 npx tsx tests/lan.ts
```

## 已知简化

- 无密码登录：用户名即身份，知道用户名的人可以在新设备上登录该账号。
- 牌表按标准包整理，个别牌的花色/点数可能与官方牌表有细微出入（不影响规则）；改 `src/shared/cards.ts` 即可。
- 观星简化为「选择放回牌堆顶的牌，其余置底」，不调整顶部牌之间的顺序。
- 洛神判定为黑色后自动继续，不逐次询问是否重复。
- 人机局是简易 AI：只保证合法动作，随机出牌/选目标，不按身份配合。
- 没有观战/托管；掉线由超时默认应答兜底。
- 无军争篇（酒、铁索、藤甲、兵粮寸断等）与扩展武将。

## 想继续扩展

- 加武将：在 `src/shared/heroes.ts` 增加数据，在 `src/server/game.ts` 对应时机加入技能分支（出牌选项、响应、伤害后、判定等）。
- 加牌：在 `src/shared/cards.ts` 增加牌，在 `useCard` 的 `switch` 中实现效果。
- 想改成 1v1 / 国战：主要改身份分配与胜负判定，牌与武将层可复用。
