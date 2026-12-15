#!/usr/bin/env node
/**
 * Halo → Hexo 同步（文章、瞬间、友链）
 *
 * 读取 Halo 公开 API，把文章 HTML 转为 Markdown 到 source/_posts/halo/*.md，
 * 并生成 moments/data.json 与 links/data.json；由 GitHub Actions 在构建前执行。
 *
 * 用法：
 *   node tools/halo-sync.mjs                 # 写入正式目录
 *   node tools/halo-sync.mjs --dry-run       # 写入 .tmp/halo-sync-preview
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { parseDocument } from 'htmlparser2'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_HALO_URL = (process.env.HALO_URL || 'https://halo.waxen233.top').replace(/\/+$/, '')
const PAGE_SIZE = 100
const MAX_PAGES = 1000
const API_TIMEOUT_MS = 15000
const TZ = 'Asia/Shanghai'

const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset', 'figure',
  'figcaption', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header',
  'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody',
  'thead', 'tfoot', 'tr', 'ul'
])

const log = (...args) => console.log('[halo-sync]', ...args)

function fail(message) {
  console.error('[halo-sync] ERROR:', message)
  process.exit(1)
}

async function api(pathname, haloUrl = DEFAULT_HALO_URL) {
  const url = `${haloUrl}${pathname}`
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'waxen-halo-sync/1.1' },
    signal: AbortSignal.timeout(API_TIMEOUT_MS)
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText} ${url}\n${body.slice(0, 500)}`)
  }
  return res.json()
}

async function paginate(basePath, label, haloUrl = DEFAULT_HALO_URL) {
  const collected = []
  const sep = basePath.includes('?') ? '&' : '?'
  for (let page = 1; ; page += 1) {
    const data = await api(`${basePath}${sep}page=${page}&size=${PAGE_SIZE}`, haloUrl)
    const items = Array.isArray(data.items) ? data.items : []
    collected.push(...items)
    if (items.length === 0) break
    if (data.hasNext === false) break
    if (typeof data.total === 'number' && collected.length >= data.total) break
    if (page >= MAX_PAGES) throw new Error(`${label}分页超过 ${MAX_PAGES} 页，停止`)
  }
  return collected
}

export function absoluteUrl(value, haloUrl = DEFAULT_HALO_URL) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) return raw
  try {
    return new URL(raw, `${haloUrl}/`).toString()
  } catch {
    return raw
  }
}

export function absolutizeHtml(html, haloUrl = DEFAULT_HALO_URL) {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\b(src|href|poster)="(\/(?!\/)[^"]*)"/g, (_, attr, value) => `${attr}="${haloUrl}${value}"`)
}

export function normalizeLink(raw, haloUrl = DEFAULT_HALO_URL) {
  const spec = raw?.spec || {}
  const url = absoluteUrl(spec.url || spec.link || '', haloUrl)
  if (!url) return null
  const priority = Number(spec.priority)
  return {
    name: spec.displayName || raw?.metadata?.name || '未命名',
    url,
    logo: absoluteUrl(spec.logo || spec.avatar || '', haloUrl),
    description: spec.description || spec.excerpt || '',
    group: spec.groupName || spec.group || spec.linkGroup || '',
    priority: Number.isFinite(priority) ? priority : 0
  }
}

export function isPublished(post) {
  const spec = post?.spec || {}
  const status = post?.status || {}
  return (
    spec.publish === true &&
    spec.deleted !== true &&
    spec.visible !== 'PRIVATE' &&
    (status.phase === 'PUBLISHED' || status.phase == null)
  )
}

export function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(d)
  const get = (type) => parts.find((p) => p.type === type)?.value || ''
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`
}

function textContent(node) {
  if (!node) return ''
  if (node.type === 'text') return node.data || ''
  return (node.children || []).map(textContent).join('')
}

function isTag(node, name) {
  return Boolean(node && node.type === 'tag' && node.name === name)
}

function renderChildren(node, opts = {}) {
  return (node.children || []).map((child) => renderNode(child, opts)).join('')
}

function renderList(node, ordered, opts) {
  const items = (node.children || []).filter((child) => isTag(child, 'li'))
  return items
    .map((li, index) => {
      const body = renderChildren(li, opts).trim().replace(/\n{2,}/g, '\n')
      const prefix = ordered ? `${index + 1}. ` : '- '
      return prefix + body.split('\n').join('\n' + ' '.repeat(prefix.length))
    })
    .join('\n') + '\n\n'
}

function collectRows(node, rows = []) {
  for (const child of node.children || []) {
    if (!child || child.type !== 'tag') continue
    if (child.name === 'tr') rows.push(child)
    else collectRows(child, rows)
  }
  return rows
}

function renderTable(node, opts) {
  const rows = collectRows(node)
  if (!rows.length) return ''

  const parsed = rows.map((tr) => ({
    cells: (tr.children || [])
      .filter((c) => c.type === 'tag' && (c.name === 'th' || c.name === 'td'))
      .map((cell) => renderChildren(cell, opts).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()),
    header: (tr.children || []).some((c) => c.type === 'tag' && c.name === 'th')
  }))
  const width = Math.max(...parsed.map((row) => row.cells.length))
  if (width === 0) return ''
  const pad = (row) => {
    const cells = row.cells.slice(0, width)
    while (cells.length < width) cells.push('')
    return `| ${cells.join(' | ')} |`
  }
  const first = parsed[0]
  const header = first.header ? first : { cells: Array(width).fill('') }
  const body = first.header ? parsed.slice(1) : parsed
  const lines = [pad(header), `| ${Array(width).fill('---').join(' | ')} |`]
  for (const row of body) lines.push(pad(row))
  return lines.join('\n') + '\n\n'
}

function codeFence(content) {
  const longest = Math.max(3, ...(content.match(/`+/g) || []).map((m) => m.length + 1))
  return '`'.repeat(longest)
}

function renderPre(node) {
  const code = node.children?.find((c) => isTag(c, 'code'))
  const raw = textContent(code || node).replace(/\n$/, '')
  const className = code?.attribs?.class || node.attribs?.class || ''
  const lang = className.match(/(?:language|lang)-([\w-]+)/)?.[1] || ''
  const fence = codeFence(raw)
  return `${fence}${lang}\n${raw}\n${fence}\n\n`
}

function renderNode(node, opts = {}) {
  if (!node) return ''
  if (node.type === 'text') {
    return opts.inline
      ? (node.data || '').replace(/\s+/g, ' ')
      : (node.data || '').replace(/[ \t]+/g, ' ')
  }
  if (node.type !== 'tag') return ''

  const name = node.name
  const haloUrl = opts.haloUrl || DEFAULT_HALO_URL
  if (name === 'script' || name === 'style' || name === 'noscript' || name === 'template') return ''
  if (name === 'br') return '  \n'
  if (name === 'hr') return '\n---\n\n'
  if (name === 'p') {
    const body = renderChildren(node, opts).replace(/\s+/g, ' ').trim()
    return body ? `${body}\n\n` : ''
  }
  if (/^h[1-6]$/.test(name)) {
    const body = renderChildren(node, opts).replace(/\s+/g, ' ').trim()
    return body ? `${'#'.repeat(Number(name[1]))} ${body}\n\n` : ''
  }
  if (name === 'strong' || name === 'b') {
    const body = renderChildren(node, opts)
    return body ? `**${body}**` : ''
  }
  if (name === 'em' || name === 'i') {
    const body = renderChildren(node, opts)
    return body ? `*${body}*` : ''
  }
  if (name === 'del' || name === 's' || name === 'strike') {
    const body = renderChildren(node, opts)
    return body ? `~~${body}~~` : ''
  }
  if (name === 'code') {
    if (node.parent && isTag(node.parent, 'pre')) return textContent(node)
    const body = textContent(node)
    if (!body) return ''
    const ticks = body.includes('`') ? '``' : '`'
    return `${ticks}${body}${ticks}`
  }
  if (name === 'pre') return renderPre(node)
  if (name === 'a') {
    const href = absoluteUrl(node.attribs?.href, haloUrl)
    const body = renderChildren(node, opts).trim()
    if (!href || href.startsWith('#')) return body
    if (!body || body === href) return href
    return `[${body}](${href})`
  }
  if (name === 'img') {
    const src = absoluteUrl(node.attribs?.src, haloUrl)
    if (!src) return ''
    const alt = (node.attribs?.alt || '').replace(/[\[\]]/g, '')
    const title = node.attribs?.title ? ` "${node.attribs.title.replace(/"/g, '\\"')}"` : ''
    return `![${alt}](${src}${title})`
  }
  if (name === 'ul') return renderList(node, false, opts)
  if (name === 'ol') return renderList(node, true, opts)
  if (name === 'li') return renderChildren(node, opts).trim() + '\n'
  if (name === 'blockquote') {
    const body = renderChildren(node, opts).trim().replace(/\n{2,}/g, '\n')
    return body ? body.split('\n').map((line) => `> ${line}`).join('\n') + '\n\n' : ''
  }
  if (name === 'table') return renderTable(node, opts)
  if (name === 'figure') {
    const body = renderChildren(node, opts).trim()
    return body ? `${body}\n\n` : ''
  }
  if (name === 'figcaption') {
    const body = renderChildren(node, opts).trim()
    return body ? `*${body}*\n\n` : ''
  }
  if (BLOCK_TAGS.has(name)) {
    const body = renderChildren(node, opts).trim()
    return body ? `${body}\n\n` : ''
  }
  return renderChildren(node, opts)
}

export function htmlToMarkdown(html, haloUrl = DEFAULT_HALO_URL) {
  const document = parseDocument(String(html || ''))
  const markdown = renderChildren(document, { haloUrl })
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return markdown ? `${markdown}\n` : ''
}

export function stripHtml(html) {
  const document = parseDocument(String(html || ''))
  return textContent(document).replace(/\s+/g, ' ').trim()
}

export function safeFileBase(slug, name) {
  return (
    String(slug || name || 'post')
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\.\./g, '')
      .replace(/^[.\s]+|[.\s]+$/g, '')
      .slice(0, 120) || name
  )
}

export function frontMatter(post, haloUrl = DEFAULT_HALO_URL) {
  const spec = post?.spec || {}
  const status = post?.status || {}
  const title = spec.title || '(无标题)'
  const date = formatDate(spec.publishTime || status.lastModifyTime)
  const updated = formatDate(status.lastModifyTime || spec.publishTime)
  const categories = (post?.categories || []).map((c) => c?.spec?.displayName).filter(Boolean)
  const tags = (post?.tags || []).map((t) => t?.spec?.displayName).filter(Boolean)
  const permalink = status.permalink
    ? `/${String(status.permalink).replace(/^\/+|\/+$/g, '')}/`
    : `/archives/${spec.slug || post?.metadata?.name}/`
  const excerpt = stripHtml(status.excerpt || spec.excerpt?.raw || '')

  const lines = ['---', `title: ${JSON.stringify(title)}`]
  if (date) lines.push(`date: ${date}`)
  if (updated) lines.push(`updated: ${updated}`)
  if (categories.length) {
    lines.push('categories:')
    for (const category of categories) lines.push(`  - ${JSON.stringify(category)}`)
  }
  if (tags.length) {
    lines.push('tags:')
    for (const tag of tags) lines.push(`  - ${JSON.stringify(tag)}`)
  }
  if (spec.cover) lines.push(`cover: ${JSON.stringify(absoluteUrl(spec.cover, haloUrl))}`)
  if (excerpt) lines.push(`description: ${JSON.stringify(excerpt)}`)
  lines.push(`permalink: ${JSON.stringify(permalink)}`)
  lines.push(`halo_id: ${JSON.stringify(post?.metadata?.name || '')}`)
  lines.push(`halo_slug: ${JSON.stringify(spec.slug || '')}`)
  lines.push('---', '')
  return lines.join('\n')
}

async function syncMoments(outPath, haloUrl) {
  const raw = await paginate('/apis/api.moment.halo.run/v1alpha1/moments', '瞬间', haloUrl)
  const now = Date.now()
  const items = raw
    .filter((moment) => {
      const spec = moment.spec || {}
      const release = new Date(spec.releaseTime || moment.metadata?.creationTimestamp || 0).getTime()
      return spec.approved === true && spec.visible === 'PUBLIC' && release <= now
    })
    .sort((a, b) => {
      const at = new Date(a.spec?.releaseTime || a.metadata?.creationTimestamp || 0).getTime()
      const bt = new Date(b.spec?.releaseTime || b.metadata?.creationTimestamp || 0).getTime()
      return bt - at
    })
    .map((moment) => {
      const spec = moment.spec || {}
      const tags = (Array.isArray(spec.tags) ? spec.tags : [])
        .map((tag) => (typeof tag === 'string' ? tag : tag?.displayName || tag?.name || ''))
        .filter(Boolean)
      return {
        id: moment.metadata?.name || '',
        time: spec.releaseTime || moment.metadata?.creationTimestamp || '',
        html: absolutizeHtml(spec.content?.html || spec.content?.raw || '', haloUrl),
        tags
      }
    })

  await fs.mkdir(path.dirname(outPath), { recursive: true })
  await fs.writeFile(outPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), items }, null, 2)}\n`, 'utf8')
  log(`瞬间：${items.length} 条 -> ${path.relative(ROOT, outPath)}`)
  return items.length
}

async function syncLinks(outPath, haloUrl) {
  const [groupData, rawLinks] = await Promise.all([
    api('/apis/api.link.halo.run/v1alpha1/linkgroups', haloUrl),
    paginate('/apis/api.link.halo.run/v1alpha1/links', '友链', haloUrl)
  ])
  const rawGroups = Array.isArray(groupData) ? groupData : Array.isArray(groupData.items) ? groupData.items : []
  const groups = []
  const byName = new Map()
  const other = { name: '__other', displayName: '友链', priority: 999, links: [] }
  byName.set(other.name, other)

  for (const raw of rawGroups) {
    const spec = raw.spec || {}
    const name = raw.metadata?.name || spec.displayName || `group-${groups.length}`
    const priority = Number(spec.priority)
    const group = {
      name,
      displayName: spec.displayName || name,
      priority: Number.isFinite(priority) ? priority : 0,
      links: []
    }
    groups.push(group)
    byName.set(name, group)
    if (group.displayName) byName.set(group.displayName, group)
  }

  for (const raw of rawLinks) {
    const link = normalizeLink(raw, haloUrl)
    if (!link) continue
    const target = byName.get(link.group) || other
    target.links.push(link)
  }

  if (other.links.length) groups.push(other)
  for (const group of groups) group.links.sort((a, b) => a.priority - b.priority)
  groups.sort((a, b) => a.priority - b.priority)
  const total = groups.reduce((sum, group) => sum + group.links.length, 0)

  await fs.mkdir(path.dirname(outPath), { recursive: true })
  await fs.writeFile(outPath, `${JSON.stringify({ updatedAt: new Date().toISOString(), total, groups }, null, 2)}\n`, 'utf8')
  log(`友链：${groups.filter((g) => g.links.length).length} 组 / ${total} 条 -> ${path.relative(ROOT, outPath)}`)
  return total
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1'
  const haloUrl = DEFAULT_HALO_URL
  const outDir = dryRun ? path.join(ROOT, '.tmp', 'halo-sync-preview') : path.join(ROOT, 'source', '_posts', 'halo')
  const momentsOut = dryRun ? path.join(outDir, 'moments.json') : path.join(ROOT, 'source', 'moments', 'data.json')
  const linksOut = dryRun ? path.join(outDir, 'links.json') : path.join(ROOT, 'source', 'links', 'data.json')
  const exclude = new Set(
    (process.env.HALO_EXCLUDE ?? 'hello-halo')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  )

  log(`Halo: ${haloUrl}`)
  log(`输出: ${outDir}${dryRun ? '（dry-run）' : ''}`)

  const posts = await paginate('/apis/api.content.halo.run/v1alpha1/posts', '文章', haloUrl)
  log(`接口返回 ${posts.length} 篇文章`)

  const candidates = posts.filter(isPublished).filter((post) => {
    const slug = post.spec?.slug || post.metadata?.name
    return !exclude.has(slug) && !exclude.has(post.spec?.slug)
  })
  log(`可同步 ${candidates.length} 篇`)

  await fs.mkdir(outDir, { recursive: true })
  const expected = new Set()
  for (const summary of candidates) {
    const detail = await api(
      `/apis/api.content.halo.run/v1alpha1/posts/${encodeURIComponent(summary.metadata.name)}`,
      haloUrl
    )
    const spec = detail.spec || {}
    const markdown = htmlToMarkdown(detail.content?.raw || detail.content?.content || '', haloUrl)
    const filename = `${safeFileBase(spec.slug, detail.metadata?.name)}.md`
    const body = `${frontMatter(detail, haloUrl)}\n${markdown}\n<!-- 由 tools/halo-sync.mjs 从 Halo 生成，请勿手改 -->\n`
    await fs.writeFile(path.join(outDir, filename), body, 'utf8')
    expected.add(filename)
    log(`+ ${filename}  ${spec.title || '(无标题)'}`)
  }

  if (!dryRun) {
    const entries = await fs.readdir(outDir, { withFileTypes: true })
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md') || expected.has(entry.name)) continue
      await fs.unlink(path.join(outDir, entry.name))
      log(`- 删除过期 ${entry.name}`)
    }
  }

  log(`完成：${expected.size} 篇`)

  try {
    await syncMoments(momentsOut, haloUrl)
  } catch (error) {
    log(`瞬间同步失败（文章已写入，保留旧数据）：${error?.message || error}`)
  }

  try {
    await syncLinks(linksOut, haloUrl)
  } catch (error) {
    log(`友链同步失败（其他数据已写入，保留旧数据）：${error?.message || error}`)
  }
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isCli) {
  main().catch((error) => fail(error?.stack || String(error)))
}
