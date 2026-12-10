#!/usr/bin/env node
/**
 * 读取 GoatCounter 站点总量，写成侧栏用的静态 JSON。
 *
 * GoatCounter 的公开计数端点由站点设置 `allow_counter` 控制；
 * `count` 是该路径的总计数，`count_unique` 是去重后的访客数。
 * 这里只读公开 JSON，不携带 API token，构建失败时保留上一次结果。
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const SITE = process.env.GOATCOUNTER_SITE || 'https://stats.waxen233.top';
const OUT = path.join(process.cwd(), 'source', 'data', 'goat-stats.json');

async function main() {
  const url = `${SITE.replace(/\/$/, '')}/counter/TOTAL.json`;
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const total = Number(data.count ?? 0);
    const unique = Number(data.count_unique ?? data.count ?? 0);
    const payload = {
      updatedAt: new Date().toISOString(),
      siteUV: Number.isFinite(unique) ? unique : 0,
      sitePV: Number.isFinite(total) ? total : 0,
    };
    await writeFile(OUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    console.log(`[goat] UV ${payload.siteUV} / PV ${payload.sitePV} -> source/data/goat-stats.json`);
  } catch (err) {
    console.warn(`[goat] 读取失败，保留旧数据：${err.message}`);
  }
}

main().catch(err => {
  console.error(`[goat] ${err.stack || err}`);
  process.exitCode = 0;
});
