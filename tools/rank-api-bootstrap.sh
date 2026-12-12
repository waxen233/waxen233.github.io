#!/usr/bin/env bash
# 2048 排行榜接口一键部署（Debian + Caddy）
# 用法：bash -c "$(curl -fsSL https://cdn.jsdelivr.net/gh/waxen233/waxen233.github.io@main/tools/rank-api-bootstrap.sh)"
set -euo pipefail

SRC1="https://cdn.jsdelivr.net/gh/waxen233/waxen233.github.io@main/tools/rank-api/rank_api.py"
SRC2="https://raw.githubusercontent.com/waxen233/waxen233.github.io/main/tools/rank-api/rank_api.py"

mkdir -p /opt/rank-api
echo "== 取接口文件"
if ! curl -fsSL --max-time 25 "$SRC1" -o /opt/rank-api/rank_api.py; then
  echo "jsDelivr 不通，换 raw.githubusercontent"
  curl -fsSL --max-time 25 "$SRC2" -o /opt/rank-api/rank_api.py
fi
head -2 /opt/rank-api/rank_api.py
python3 -c "import ast;ast.parse(open('/opt/rank-api/rank_api.py',encoding='utf-8').read());print('python 语法 ok')"

echo "== 建用户与目录"
id -u rankapi >/dev/null 2>&1 || useradd --system --home /opt/rank-api --shell /usr/sbin/nologin rankapi
chown -R rankapi:rankapi /opt/rank-api
chmod 755 /opt/rank-api

echo "== 写 systemd 服务"
cat > /etc/systemd/system/rank-api.service <<'UNIT'
[Unit]
Description=2048 leaderboard api
After=network.target

[Service]
Type=simple
User=rankapi
WorkingDirectory=/opt/rank-api
Environment=RANK_ORIGINS=https://waxen233.top,http://127.0.0.1:4194,http://localhost:4000
Environment=RANK_BOARD=/opt/rank-api/board.json
Environment=RANK_PORT=8788
ExecStart=/usr/bin/python3 /opt/rank-api/rank_api.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable rank-api >/dev/null 2>&1 || true
systemctl restart rank-api
sleep 1

echo "== 给 Caddy 加 /rank-api/*"
cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.bak-$(date +%s)"
if grep -q '/rank-api' /etc/caddy/Caddyfile; then
  echo "caddy: /rank-api 已经有反向代理，跳过"
else
python3 - <<'PATCH'
path = '/etc/caddy/Caddyfile'
src = open(path, encoding='utf-8').read()
if 'rank-api' in src:
    print('caddy: 已经加过了，跳过')
    raise SystemExit(0)
lines = src.splitlines()
out, i, done = [], 0, False
while i < len(lines):
    line = lines[i]
    out.append(line)
    if not done and line.strip().startswith('halo.waxen233.top'):
        depth = line.count('{') - line.count('}')
        i += 1
        while i < len(lines):
            cur = lines[i]
            depth += cur.count('{') - cur.count('}')
            if depth == 0:
                out += ['    handle_path /rank-api/* {',
                        '        reverse_proxy 127.0.0.1:8788',
                        '    }', cur]
                done = True
                i += 1
                break
            out.append(cur)
            i += 1
        continue
    i += 1
if not done:
    raise SystemExit('没找到 halo.waxen233.top 站块，未做修改')
open(path, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('caddy: 已写入')
PATCH

fi
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
sleep 2

echo "== 自检"
echo -n "本机: "; curl -s --max-time 5 http://127.0.0.1:8788/top || echo 失败
echo
echo -n "公网: "; curl -s --max-time 10 https://halo.waxen233.top/rank-api/top || echo 失败
echo
echo "== 完"
