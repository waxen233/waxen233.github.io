#!/usr/bin/env node
/**
 * Halo → Hexo 文章同步（最小闭环）
 *
 * 读取 Halo 已发布文章，把 content.raw 的 HTML 转成 Markdown，
 * 生成到 source/_posts/halo/*.md；由 GitHub Actions 在构建前执行。
 *
 * 用法：
 *   node tools/halo-sync.mjs                 # 写入 source/_posts/halo
 *   node tools/halo-sync.mjs --dry-run       # 写到 .tmp/halo-sync-preview，不碰正式目录
 *   HALO_URL=https://... node tools/halo-sync.mjs
 *   HALO_EXCLUDE=hello-halo,another node tools/halo-sync.mjs
 *
 * 只处理已发布、公开、未删除的文章；不读取草稿/私密文章，所以默认不需要 token。
 * 图片和站内链接暂时指向 Halo 的绝对地址，后续再做本地化。
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { parseDocument } from 'htmlparser2'
import { marked } from 'marked'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HALO_URL = (process.env.HALO_URL || 'https://halo.waxen233.top').replace(/\/+$/, '')
const DRY_RUN = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1'
const OUT_DIR = DRY_RUN
  ? path.join(ROOT, '.tmp', 'halo-sync-preview')
  : path.join(ROOT, 'source', '_posts', 'halo')
const MOMENTS_API = '/apis/api.moment.halo.run/v1alpha1/moments'
const MOMENTS_OUT = DRY_RUN
  ? path.join(OUT_DIR, 'moments.json')
  : path.join(ROOT, 'source', 'moments', 'data.json')
const LINKS_API = '/apis/api.link.halo.run/v1alpha1'
const LINKS_OUT = DRY_RUN
  ? path.join(OUT_DIR, 'links.json')
  : path.join(ROOT, 'source', 'links', 'data.json')
const DOCS_API = '/apis/api.minidocs.halo.run/v1alpha1'
const DOCS_OUT = DRY_RUN
  ? path.join(OUT_DIR, 'docs.json')
  : path.join(ROOT, 'source', 'docs', 'data.json')
const EXCLUDE = new Set(
  (process.env.HALO_EXCLUDE ?? 'hello-halo')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
)
const PAGE_SIZE = 100
const TZ = 'Asia/Shanghai'

const log = (...args) => console.log('[halo-sync]', ...args)

function fail(message) {
  console.error('[halo-sync] ERROR:', message)
  process.exit(1)
}

async function api(pathname) {
  const url = `${HALO_URL}${pathname}`
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'waxen-halo-sync/1.0' }
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    fail(`${res.status} ${res.statusText} ${url}\n${body.slice(0, 500)}`)
  }
  return res.json()
}

async function apiOptional(pathname) {
  const url = `${HALO_URL}${pathname}`
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'waxen-halo-sync/1.0' }
  })
  if ([401, 403, 404].includes(res.status)) return null
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`${res.status} ${res.statusText} ${url}\n${body.slice(0, 300)}`)
  }
  return res.json()
}

async function listPosts() {
  const posts = []
  for (let page = 1; ; page += 1) {
    const data = await api(
      `/apis/api.content.halo.run/v1alpha1/posts?page=${page}&size=${PAGE_SIZE}`
    )
    const items = Array.isArray(data.items) ? data.items : []
    posts.push(...items)
    if (items.length === 0) break
    if (posts.length >= (data.total || 0)) break
    if (page > 1000) fail('分页超过 1000 页，停止')
  }
  return posts
}

async function listMoments() {
  const moments = []
  for (let page = 1; ; page += 1) {
    const data = await api(`${MOMENTS_API}?page=${page}&size=${PAGE_SIZE}`)
    const items = Array.isArray(data.items) ? data.items : []
    moments.push(...items)
    if (items.length === 0) break
    if (data.hasNext === false) break
    if (moments.length >= (data.total || 0)) break
    if (page > 1000) fail('瞬间分页超过 1000 页，停止')
  }
  return moments
}

function absolutizeHtml(html) {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\b(src|href|poster)="(\/(?!\/)[^"]*)"/g, (_, attr, value) => {
      return `${attr}="${HALO_URL}${value}"`
    })
}

async function syncMoments() {
  const raw = await listMoments()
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
        html: absolutizeHtml(spec.content?.html || spec.content?.raw || ''),
        tags
      }
    })

  await fs.mkdir(path.dirname(MOMENTS_OUT), { recursive: true })
  await fs.writeFile(
    MOMENTS_OUT,
    `${JSON.stringify({ updatedAt: new Date().toISOString(), items }, null, 2)}\n`,
    'utf8'
  )
  log(`瞬间：${items.length} 条 -> ${path.relative(ROOT, MOMENTS_OUT)}`)
  return items.length
}

async function listLinkGroups() {
  const data = await api(`${LINKS_API}/linkgroups`)
  if (Array.isArray(data)) return data
  return Array.isArray(data.items) ? data.items : []
}

async function listLinks() {
  const links = []
  for (let page = 1; ; page += 1) {
    const data = await api(`${LINKS_API}/links?page=${page}&size=${PAGE_SIZE}`)
    const items = Array.isArray(data.items) ? data.items : []
    links.push(...items)
    if (items.length === 0) break
    if (data.hasNext === false) break
    if (links.length >= (data.total || 0)) break
    if (page > 1000) fail('友链分页超过 1000 页，停止')
  }
  return links
}

function normalizeLink(raw) {
  const spec = raw.spec || {}
  const url = absoluteUrl(spec.url || spec.link || '')
  if (!url) return null
  return {
    name: spec.displayName || raw.metadata?.name || '未命名',
    url,
    logo: absoluteUrl(spec.logo || spec.avatar || ''),
    description: spec.description || spec.excerpt || '',
    group: spec.groupName || spec.group || spec.linkGroup || '',
    priority: Number.isFinite(Number(spec.priority)) ? Number(spec.priority) : 0
  }
}

async function syncLinks() {
  const [rawGroups, rawLinks] = await Promise.all([listLinkGroups(), listLinks()])
  const groups = []
  const byName = new Map()
  const other = { name: '__other', displayName: '友链', priority: 999, links: [] }
  byName.set(other.name, other)

  for (const raw of rawGroups) {
    const spec = raw.spec || {}
    const name = raw.metadata?.name || spec.displayName || `group-${groups.length}`
    const group = {
      name,
      displayName: spec.displayName || name,
      priority: Number.isFinite(Number(spec.priority)) ? Number(spec.priority) : 0,
      links: []
    }
    groups.push(group)
    byName.set(name, group)
    if (group.displayName) byName.set(group.displayName, group)
  }

  for (const raw of rawLinks) {
    const link = normalizeLink(raw)
    if (!link) continue
    const target = byName.get(link.group) || other
    target.links.push(link)
  }

  if (other.links.length) groups.push(other)
  for (const group of groups) group.links.sort((a, b) => a.priority - b.priority)
  groups.sort((a, b) => a.priority - b.priority)
  const total = groups.reduce((sum, group) => sum + group.links.length, 0)

  await fs.mkdir(path.dirname(LINKS_OUT), { recursive: true })
  await fs.writeFile(
    LINKS_OUT,
    `${JSON.stringify({ updatedAt: new Date().toISOString(), total, groups }, null, 2)}\n`,
    'utf8'
  )
  log(`友链：${groups.filter((g) => g.links.length).length} 组 / ${total} 条 -> ${path.relative(ROOT, LINKS_OUT)}`)
  return total
}

function flattenDocTree(nodes, out = []) {
  for (const node of Array.isArray(nodes) ? nodes : []) {
    const slug = node.slug || node.spec?.slug || ''
    const title = node.title || node.spec?.title || slug
    if (slug) out.push({ slug, title, summary: node.summary || node.spec?.summary || '' })
    if (Array.isArray(node.children)) flattenDocTree(node.children, out)
  }
  return out
}

async function syncDocs() {
  const kbData = await apiOptional(`${DOCS_API}/knowledgebases?size=50`)
  if (!kbData) {
    log('知识库：匿名阅读未开启或接口不可用，保留旧数据')
    return 0
  }

  const kbs = []
  const source = Array.isArray(kbData) ? kbData : kbData.items || []
  for (const kb of source) {
    const spec = kb.spec || {}
    if (spec.publicVisible === false) continue
    const slug = spec.slug || kb.metadata?.name
    if (!slug) continue

    const tree = await apiOptional(
      `${DOCS_API}/knowledgebases/${encodeURIComponent(slug)}/tree`
    )
    const treeItems = Array.isArray(tree) ? tree : tree?.items || []
    let flat = flattenDocTree(treeItems)
    if (!flat.length) {
      const list = await apiOptional(
        `${DOCS_API}/knowledgebases/${encodeURIComponent(slug)}/docs?page=1&size=100`
      )
      const listItems = Array.isArray(list) ? list : list?.items || []
      flat = flattenDocTree(listItems)
    }

    const docs = []
    for (const node of flat) {
      const detail = await apiOptional(
        `${DOCS_API}/knowledgebases/${encodeURIComponent(slug)}/docs/${encodeURIComponent(node.slug)}`
      )
      if (!detail) continue
      const raw = String(detail.spec?.raw || '').trim()
      if (!raw) continue
      docs.push({
        slug: node.slug,
        title: detail.spec?.title || node.title,
        summary: detail.spec?.summary || node.summary || '',
        html: absolutizeHtml(marked.parse(raw))
      })
    }

    if (!docs.length) continue
    kbs.push({
      name: kb.metadata?.name || slug,
      slug,
      displayName: spec.displayName || slug,
      description: spec.description || '',
      docs
    })
  }

  if (!kbs.length) {
    log('知识库：没有可同步的公开文档，保留旧数据')
    return 0
  }

  await fs.mkdir(path.dirname(DOCS_OUT), { recursive: true })
  await fs.writeFile(
    DOCS_OUT,
    `${JSON.stringify({ updatedAt: new Date().toISOString(), kbs }, null, 2)}\n`,
    'utf8'
  )
  const total = kbs.reduce((sum, kb) => sum + kb.docs.length, 0)
  log(`知识库：${kbs.length} 个 / ${total} 篇 -> ${path.relative(ROOT, DOCS_OUT)}`)
  return total
}

function isPublished(post) {
  const spec = post.spec || {}
  const status = post.status || {}
  return (
    spec.publish === true &&
    spec.deleted !== true &&
    spec.visible !== 'PRIVATE' &&
    (status.phase === 'PUBLISHED' || status.phase == null)
  )
}

function formatDate(iso) {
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

function absoluteUrl(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) return raw
  try {
    return new URL(raw, `${HALO_URL}/`).toString()
  } catch {
    return raw
  }
}

function textContent(node) {
  if (!node) return ''
  if (node.type === 'text') return node.data || ''
  const children = node.children || []
  return children.map(textContent).join('')
}

const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset', 'figure',
  'figcaption', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header',
  'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody',
  'thead', 'tfoot', 'tr', 'ul'
])

function isTag(node, name) {
  return node && node.type === 'tag' && node.name === name
}

function renderChildren(node, opts = {}) {
  return (node.children || []).map((child) => renderNode(child, opts)).join('')
}

function renderInline(node) {
  return renderNode(node, { inline: true }).replace(/\s+/g, ' ')
}

function renderList(node, ordered) {
  const items = (node.children || []).filter((child) => isTag(child, 'li'))
  return items
    .map((li, index) => {
      let body = renderChildren(li).trim()
      body = body.replace(/\n{2,}/g, '\n')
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

function renderTable(node) {
  const rows = collectRows(node)
  if (!rows.length) return ''

  const parsed = rows.map((tr) => ({
    cells: (tr.children || [])
      .filter((c) => c.type === 'tag' && (c.name === 'th' || c.name === 'td'))
      .map((cell) => renderChildren(cell).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()),
    header: (tr.children || []).some((c) => c.type === 'tag' && c.name === 'th')
  }))
  const width = Math.max(...parsed.map((row) => row.cells.length))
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
    if (opts.inline) return (node.data || '').replace(/\s+/g, ' ')
    return (node.data || '').replace(/[ \t]+/g, ' ')
  }
  if (node.type === 'comment' || node.type === 'directive') return ''
  if (node.type !== 'tag') return ''

  const name = node.name
  if (name === 'script' || name === 'style' || name === 'noscript' || name === 'template') return ''
  if (name === 'br') return '  \n'
  if (name === 'hr') return '\n---\n\n'
  if (name === 'p') {
    const body = renderChildren(node).replace(/\s+/g, ' ').trim()
    return body ? `${body}\n\n` : ''
  }
  if (/^h[1-6]$/.test(name)) {
    const level = Number(name[1])
    const body = renderChildren(node).replace(/\s+/g, ' ').trim()
    return body ? `${'#'.repeat(level)} ${body}\n\n` : ''
  }
  if (name === 'strong' || name === 'b') {
    const body = renderChildren(node)
    return body ? `**${body}**` : ''
  }
  if (name === 'em' || name === 'i') {
    const body = renderChildren(node)
    return body ? `*${body}*` : ''
  }
  if (name === 'del' || name === 's' || name === 'strike') {
    const body = renderChildren(node)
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
    const href = absoluteUrl(node.attribs?.href)
    const body = renderChildren(node).trim()
    if (!href || href.startsWith('#')) return body
    if (!body || body === href) return href
    return `[${body}](${href})`
  }
  if (name === 'img') {
    const src = absoluteUrl(node.attribs?.src)
    if (!src) return ''
    const alt = (node.attribs?.alt || '').replace(/[\[\]]/g, '')
    const title = node.attribs?.title ? ` "${node.attribs.title.replace(/"/g, '\\"')}"` : ''
    return `![${alt}](${src}${title})`
  }
  if (name === 'ul') return renderList(node, false)
  if (name === 'ol') return renderList(node, true)
  if (name === 'li') return renderChildren(node).trim() + '\n'
  if (name === 'blockquote') {
    const body = renderChildren(node).trim().replace(/\n{2,}/g, '\n')
    return body ? body.split('\n').map((line) => `> ${line}`).join('\n') + '\n\n' : ''
  }
  if (name === 'table') return renderTable(node)
  if (name === 'figure') {
    const body = renderChildren(node).trim()
    return body ? `${body}\n\n` : ''
  }
  if (name === 'figcaption') {
    const body = renderChildren(node).trim()
    return body ? `*${body}*\n\n` : ''
  }
  if (BLOCK_TAGS.has(name)) {
    const body = renderChildren(node).trim()
    return body ? `${body}\n\n` : ''
  }
  return renderChildren(node)
}

function htmlToMarkdown(html) {
  const document = parseDocument(String(html || ''))
  let markdown = renderChildren(document)
  markdown = markdown
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return markdown ? `${markdown}\n` : ''
}

function stripHtml(html) {
  const document = parseDocument(String(html || ''))
  return textContent(document).replace(/\s+/g, ' ').trim()
}

function safeFileBase(slug, name) {
  return String(slug || name || 'post')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.\./g, '')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 120) || name
}

function frontMatter(post) {
  const spec = post.spec || {}
  const status = post.status || {}
  const title = spec.title || '(无标题)'
  const date = formatDate(spec.publishTime || status.lastModifyTime)
  const updated = formatDate(status.lastModifyTime || spec.publishTime)
  const categories = (post.categories || []).map((c) => c?.spec?.displayName).filter(Boolean)
  const tags = (post.tags || []).map((t) => t?.spec?.displayName).filter(Boolean)
  const permalink = status.permalink
    ? `/${String(status.permalink).replace(/^\/+|\/+$/g, '')}/`
    : `/archives/${spec.slug || post.metadata?.name}/`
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
  if (spec.cover) lines.push(`cover: ${JSON.stringify(absoluteUrl(spec.cover))}`)
  if (excerpt) lines.push(`description: ${JSON.stringify(excerpt)}`)
  lines.push(`permalink: ${JSON.stringify(permalink)}`)
  lines.push(`halo_id: ${JSON.stringify(post.metadata?.name || '')}`)
  lines.push(`halo_slug: ${JSON.stringify(spec.slug || '')}`)
  lines.push('---', '')
  return lines.join('\n')
}

async function writePost(post) {
  const spec = post.spec || {}
  const html = post.content?.raw || post.content?.content || ''
  const markdown = htmlToMarkdown(html)
  const base = safeFileBase(spec.slug, post.metadata?.name)
  const filename = `${base}.md`
  const filePath = path.join(OUT_DIR, filename)
  const body = `${frontMatter(post)}\n${markdown}\n<!-- 由 tools/halo-sync.mjs 从 Halo 生成，请勿手改 -->\n`
  await fs.writeFile(filePath, body, 'utf8')
  return { filename, title: spec.title || '(无标题)' }
}

async function main() {
  log(`Halo: ${HALO_URL}`)
  log(`输出: ${OUT_DIR}${DRY_RUN ? '（dry-run）' : ''}`)
  const posts = await listPosts()
  log(`接口返回 ${posts.length} 篇文章`)

  const candidates = posts.filter(isPublished).filter((post) => {
    const slug = post.spec?.slug || post.metadata?.name
    return !EXCLUDE.has(slug) && !EXCLUDE.has(post.spec?.slug)
  })
  log(`可同步 ${candidates.length} 篇`)

  await fs.mkdir(OUT_DIR, { recursive: true })
  const expected = new Set()
  const written = []
  for (const summary of candidates) {
    const detail = await api(
      `/apis/api.content.halo.run/v1alpha1/posts/${encodeURIComponent(summary.metadata.name)}`
    )
    const result = await writePost(detail)
    expected.add(result.filename)
    written.push(result)
    log(`+ ${result.filename}  ${result.title}`)
  }

  if (!DRY_RUN) {
    const entries = await fs.readdir(OUT_DIR, { withFileTypes: true })
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue
      if (expected.has(entry.name)) continue
      await fs.unlink(path.join(OUT_DIR, entry.name))
      log(`- 删除过期 ${entry.name}`)
    }
  }

  log(`完成：${written.length} 篇`)

  try {
    await syncMoments()
  } catch (error) {
    log(`瞬间同步失败（文章已写入，保留旧数据）：${error?.message || error}`)
  }

  try {
    await syncLinks()
  } catch (error) {
    log(`友链同步失败（其他数据已写入，保留旧数据）：${error?.message || error}`)
  }

  try {
    await syncDocs()
  } catch (error) {
    log(`知识库同步失败（其他数据已写入，保留旧数据）：${error?.message || error}`)
  }
}

main().catch((error) => fail(error?.stack || String(error)))
