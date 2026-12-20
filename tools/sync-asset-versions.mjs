#!/usr/bin/env node
/**
 * 自动同步并校验静态资源的 ?v=<sha256前8位> 查询参数，
 * 彻底消除改完 CSS/JS 忘记递增版本号导致的 10 分钟缓存旧文件问题。
 *
 * 用法：
 *   node tools/sync-asset-versions.mjs          # 就地同步 _config.butterfly.yml 与 source/album/index.md
 *   node tools/sync-asset-versions.mjs --check  # 只校验不改文件，失配时退出码为 1（CI / npm test 使用）
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// 注：source/anon/index.html 由站外 爱音站/deploy.py 同步覆盖，不纳入自动改写
const TARGETS = [
  '_config.butterfly.yml',
  'source/album/index.md',
  'source/2048/index.md',
  'source/play-legacy/index.md',
  'source/player-demo/index.md'
]
const ASSET_RE = /((?:\/css\/|\/js\/|\/widgets\/)[A-Za-z0-9._/-]+\.(?:css|js))\?v=([A-Za-z0-9_-]+)/g

export function hashFile(absPath) {
  // 统一把文本资产按 LF 规范化后再算哈希，保证 Windows 与 Linux CI 哈希 100% 一致
  const normalized = fs.readFileSync(absPath, 'utf8').replace(/\r\n/g, '\n')
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex').slice(0, 8)
}

export function syncTargets({ root = ROOT, checkOnly = false } = {}) {
  const changes = []
  const missing = []

  for (const relTarget of TARGETS) {
    const absTarget = path.join(root, relTarget)
    if (!fs.existsSync(absTarget)) continue
    const original = fs.readFileSync(absTarget, 'utf8')

    const updated = original.replace(ASSET_RE, (match, assetPath, currentVer) => {
      const absAsset = path.join(root, 'source', assetPath.replace(/^\/+/, ''))
      if (!fs.existsSync(absAsset)) {
        missing.push({ target: relTarget, asset: assetPath })
        return match
      }
      const expected = hashFile(absAsset)
      if (currentVer !== expected) {
        changes.push({ target: relTarget, asset: assetPath, from: currentVer, to: expected })
        return `${assetPath}?v=${expected}`
      }
      return match
    })

    if (!checkOnly && updated !== original) {
      fs.writeFileSync(absTarget, updated, 'utf8')
    }
  }

  return { changes, missing }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isCli) {
  const checkOnly = process.argv.includes('--check')
  const { changes, missing } = syncTargets({ checkOnly })

  if (missing.length) {
    for (const item of missing) {
      console.error(`[assets] 引用了不存在的文件: ${item.asset} (${item.target})`)
    }
    process.exit(1)
  }

  if (checkOnly) {
    if (changes.length) {
      console.error('[assets] 以下资源版本号与文件内容不一致，请运行 npm run assets:sync:')
      for (const c of changes) {
        console.error(`  ${c.target}: ${c.asset} (?v=${c.from} -> ?v=${c.to})`)
      }
      process.exit(1)
    }
    console.log('[assets] 所有静态资源版本号与文件内容哈希一致')
  } else {
    if (!changes.length) {
      console.log('[assets] 所有静态资源版本号已是最新')
    } else {
      for (const c of changes) {
        console.log(`[assets] 更新 ${c.target}: ${c.asset} ?v=${c.from} -> ?v=${c.to}`)
      }
    }
  }
}
