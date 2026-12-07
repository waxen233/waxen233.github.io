import { useEffect, useRef, useState } from 'react'
import PromptBar from './PromptBar'
import { SEARCH_CSS } from './promptbar-css'

if (typeof document !== 'undefined' && !document.getElementById('sb-style')) {
  const tag = document.createElement('style')
  tag.id = 'sb-style'
  tag.textContent = SEARCH_CSS
  document.head.appendChild(tag)
}

type Hit = {
  title: string
  url: string
  date: string
  tags: string[]
  excerpt: string
}

/**
 * 用 PromptBar 当搜索框：输入关键词回车 → 拉 /search.xml（hexo-generator-searchdb 生成）
 * 这里做的是纯前端过滤，不联网。
 */
let cache: Hit[] | null = null
let loading: Promise<Hit[]> | null = null

function stripTags(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function loadIndex(): Promise<Hit[]> {
  if (cache) return Promise.resolve(cache)
  if (loading) return loading
  loading = fetch('/search.xml', { cache: 'force-cache' })
    .then((r) => (r.ok ? r.text() : ''))
    .then((xml) => {
      if (!xml) throw new Error('search.xml 没拿到')
      const doc = new DOMParser().parseFromString(xml, 'text/xml')
      const out: Hit[] = []
      doc.querySelectorAll('entry').forEach((e) => {
        const title = e.querySelector('title')?.textContent?.trim() ?? ''
        const url = e.querySelector('url')?.textContent?.trim() ?? ''
        const date = e.querySelector('date')?.textContent?.trim() ?? ''
        const content = stripTags(e.querySelector('content')?.textContent ?? '')
        const tags = Array.from(e.querySelectorAll('tags > tag')).map((t) => t.textContent?.trim() ?? '')
        out.push({ title, url, date, tags, excerpt: content })
      })
      cache = out
      return out
    })
    .finally(() => {
      loading = null
    })
  return loading
}

function score(hit: Hit, words: string[]) {
  const title = hit.title.toLowerCase()
  const body = hit.excerpt.toLowerCase()
  const tags = hit.tags.join(' ').toLowerCase()
  let s = 0
  for (const w of words) {
    if (title.includes(w)) s += 8
    if (tags.includes(w)) s += 4
    const n = body.split(w).length - 1
    s += Math.min(n, 6)
  }
  return s
}

function snippet(text: string, words: string[]) {
  const lower = text.toLowerCase()
  let at = -1
  for (const w of words) {
    const i = lower.indexOf(w)
    if (i >= 0 && (at < 0 || i < at)) at = i
  }
  const start = Math.max(0, at - 30)
  const cut = text.slice(start, start + 120)
  return `${start > 0 ? '…' : ''}${cut}${start + 120 < text.length ? '…' : ''}`
}

export default function SearchBox({
  width = 520,
  placeholder = '搜索文章…试试输入「Hexo」',
}: {
  width?: number
  placeholder?: string
}) {
  const [busy, setBusy] = useState(false)
  const [hits, setHits] = useState<Hit[]>([])
  const [words, setWords] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const [dark, setDark] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const read = () => setDark(document.documentElement.getAttribute('data-theme') === 'dark')
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  const onSend = async (text: string) => {
    const q = text.trim()
    if (!q) return
    setBusy(true)
    setMsg('')
    try {
      const index = await loadIndex()
      const ws = q.toLowerCase().split(/\s+/).filter(Boolean)
      const ranked = index
        .map((h) => ({ h, s: score(h, ws) }))
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s)
        .slice(0, 8)
        .map((x) => x.h)
      setWords(ws)
      setHits(ranked)
      setMsg(ranked.length ? `找到 ${ranked.length} 篇` : `没有匹配「${q}」的文章`)
    } catch (err) {
      setMsg('搜索索引加载失败：' + (err as Error).message)
      setHits([])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sb" ref={wrap} data-dark={dark ? '' : undefined} style={{ maxWidth: width }}>
      <PromptBar
        placeholder={placeholder}
        models={[]}
        efforts={[]}
        sources={[]}
        commands={[]}
        busy={busy}
        onSend={(text) => {
          void onSend(text)
        }}
        background={dark ? '#14161d' : '#ffffff'}
        color={dark ? '#e8eaf0' : '#20242c'}
        menuBackground={dark ? '#1d2028' : '#f4f5f8'}
        sparkColor="#e586a6"
        width={width}
        radius={18}
      />
      {msg ? <p className="sb-msg">{msg}</p> : null}
      {hits.length ? (
        <ul className="sb-list">
          {hits.map((h) => (
            <li key={h.url}>
              <a className="sb-item" href={h.url}>
                <span className="sb-title">{h.title || '(无标题)'}</span>
                <span className="sb-excerpt">{snippet(h.excerpt, words)}</span>
                <span className="sb-meta">
                  {h.date ? <em>{h.date.slice(0, 10)}</em> : null}
                  {h.tags.slice(0, 3).map((t) => (
                    <em key={t}>#{t}</em>
                  ))}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
