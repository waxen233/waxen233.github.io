import { useEffect, useRef, useState } from 'react'
import PromptBar from './PromptBar'
import { search, snippet, type Hit } from './search-core'
import { OVERLAY_CSS } from './promptbar-css'

if (typeof document !== 'undefined' && !document.getElementById('so-style')) {
  const tag = document.createElement('style')
  tag.id = 'so-style'
  tag.textContent = OVERLAY_CSS
  document.head.appendChild(tag)
}

const SEARCH_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="M16 16l4.2 4.2"/></svg>'

export default function SearchOverlay() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hits, setHits] = useState<Hit[]>([])
  const [words, setWords] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const [dark, setDark] = useState(false)
  const panel = useRef<HTMLDivElement>(null)

  /* 深浅色跟随主题 */
  useEffect(() => {
    const read = () => setDark(document.documentElement.getAttribute('data-theme') === 'dark')
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  /* 导航里的「搜索」菜单项改成打开浮层；Ctrl/⌘ + K 也能唤起 */
  useEffect(() => {
    const onMenuClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href="/search/"], a[href="/search"]')
      if (a) {
        e.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener('click', onMenuClick)

    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('click', onMenuClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  /* 打开时锁滚动，并让输入框拿到焦点 */
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => {
      panel.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus()
    }, 60)
    return () => {
      document.body.style.overflow = prev
      window.clearTimeout(t)
    }
  }, [open])

  const run = async (text: string) => {
    const q = text.trim()
    if (!q) return
    setBusy(true)
    setMsg('')
    try {
      const { hits: list, words: ws } = await search(q)
      setHits(list)
      setWords(ws)
      setMsg(list.length ? `找到 ${list.length} 篇` : `没有匹配「${q}」的文章`)
    } catch (err) {
      setHits([])
      setMsg('搜索索引加载失败：' + (err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null

  return (
    <div className="so" data-dark={dark ? '' : undefined} role="dialog" aria-modal="true" aria-label="搜索">
      <div className="so-backdrop" onClick={() => setOpen(false)} />
      <div className="so-panel" ref={panel}>
        <PromptBar
          placeholder="搜索文章…（Esc 关闭）"
          models={[]}
          efforts={[]}
          sources={[]}
          commands={[]}
          busy={busy}
          width={620}
          radius={20}
          onSend={(text) => {
            void run(text)
          }}
          background={dark ? '#14161d' : '#ffffff'}
          color={dark ? '#e8eaf0' : '#20242c'}
          menuBackground={dark ? '#1d2028' : '#f4f5f8'}
          sparkColor="#e586a6"
        />
        {msg ? <p className="so-msg">{msg}</p> : null}
        {hits.length ? (
          <ul className="so-list">
            {hits.map((h) => (
              <li key={h.url}>
                <a
                  className="so-item"
                  href={h.url}
                  onClick={() => {
                    setOpen(false)
                  }}
                >
                  <span className="so-title">{h.title || '(无标题)'}</span>
                  {h.excerpt ? <span className="so-excerpt">{snippet(h.excerpt, words)}</span> : null}
                  <span className="so-meta">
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
        <p className="so-hint">
          <kbd>Ctrl</kbd> + <kbd>K</kbd> 随时唤起
        </p>
      </div>
    </div>
  )
}
