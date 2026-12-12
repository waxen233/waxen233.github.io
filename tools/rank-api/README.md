# rank-api

给网页小游戏用的排行榜服务。一个文件、Python 标准库、不用数据库，数据就是一张 JSON 表。

适合这种场景：静态站（Hexo/Hugo/Astro/纯 HTML）想加一个「最高分排行」，又不想为此上一个正经后端。

- 提交分数、按名字去重留最高
- 榜单分页，默认前 10
- 同一 IP 限流（分钟/小时两个窗口）
- CORS 白名单，只放你自己的站点
- 数据落在 `board.json`，可以直接改、直接备份

## 快速开始

### Docker

```bash
docker run -d --name rank-api -p 127.0.0.1:8788:8788 \
  -e RANK_ORIGINS="https://your.site" \
  -v "$PWD/data:/data" \
  --restart unless-stopped \
  ghcr.io/you/rank-api:latest
```

本地构建：

```bash
docker build -t rank-api .
docker run -d --name rank-api -p 127.0.0.1:8788:8788 -e RANK_ORIGINS="http://localhost:8080" -v "$PWD/data:/data" rank-api
```

或者用 compose：

```bash
docker compose up -d
```

### 直接跑

没有第三方依赖，Python 3.9+ 即可：

```bash
RANK_ORIGINS="https://your.site" python3 rank_api.py
```

### systemd

```ini
[Unit]
Description=rank-api
After=network.target

[Service]
User=rankapi
WorkingDirectory=/opt/rank-api
Environment=RANK_ORIGINS=https://your.site
Environment=RANK_BOARD=/opt/rank-api/board.json
ExecStart=/usr/bin/python3 /opt/rank-api/rank_api.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

## 配置

全部走环境变量，都有默认值。

| 变量 | 默认 | 作用 |
| --- | --- | --- |
| `RANK_HOST` | `127.0.0.1` | 监听地址，容器里用 `0.0.0.0` |
| `RANK_PORT` | `8788` | 端口 |
| `RANK_BOARD` | 脚本同目录 `board.json` | 数据文件 |
| `RANK_ORIGINS` | `http://localhost:8080` | CORS 白名单，逗号分隔，`*` 表示不限制 |
| `RANK_MIN_SCORE` | `128` | 最低收录分 |
| `RANK_MAX_SCORE` | `10000000` | 最高分上限，挡明显伪造 |
| `RANK_NAME_MAX` | `12` | 昵称长度上限 |
| `RANK_NAME_EXTRA` | 空 | 昵称里额外允许的字符，比如 `·` |
| `RANK_KEEP` | `100` | 榜最多留多少条 |
| `RANK_PAGE_SIZE` | `10` | 默认每页条数 |
| `RANK_MAX_PAGE_SIZE` | `20` | 每页条数上限 |
| `RANK_PER_MINUTE` | `3` | 同 IP 每分钟提交次数 |
| `RANK_PER_HOUR` | `20` | 同 IP 每小时提交次数 |
| `RANK_PREFIX` | 空 | 如果反代不剥前缀，填 `/rank-api` |

## 接口

`GET /top?page=1&size=10`

```json
{"board": [{"name": "阿灯", "score": 2048, "at": "2026-12-12T08:59:15Z"}], "total": 1, "page": 1, "size": 10}
```

`POST /score`

```json
{"name": "阿灯", "score": 2048}
```

返回 `{"ok": true, "best": 2048, "rank": 1}`。同名只保留最高分。

错误码：`bad_name`、`bad_score`、`bad_json`、`rate_limited`（429）、`rate_limited_hour`（429）。

`GET /health` → `{"ok": true, "entries": 3}`。容器健康检查用它。

路径带不带前缀都行：`/top` 和 `/rank-api/top` 等价，所以反代剥不剥前缀都不影响。

## 反代

Caddy，挂在 `game.example.com` 下：

```caddy
handle_path /rank-api/* {
    reverse_proxy 127.0.0.1:8788
}
```

Nginx：

```nginx
location /rank-api/ {
    proxy_pass http://127.0.0.1:8788/;
    proxy_set_header X-Real-IP $remote_addr;
}
```

限流按 IP 算，反代时记得把真实 IP 传过去（`X-Real-IP` 或 `X-Forwarded-For`），否则所有人共用一个桶。

## 前端调用

```js
const API = 'https://game.example.com/rank-api';

fetch(`${API}/top?page=1&size=10`)
  .then((r) => r.json())
  .then(({ board }) => console.log(board));

fetch(`${API}/score`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: '阿灯', score: 2048 }),
});
```

## 注意

- 分数是客户端报的，改前端就能刷。想认真防作弊得在服务端跑游戏逻辑，这个服务不负责。
- `board.json` 是唯一状态，备份它就是备份整个榜。
- 限流是进程内内存计数，重启清零。

MIT。
