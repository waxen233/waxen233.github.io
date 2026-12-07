import { useEffect, useRef, useState } from 'react'
import { search, snippet, type Hit } from './search-core'

const CSS = `
.hs {
  position: fixed;
  left: clamp(14px, 2.4vw, 34px);
  top: 50%;
  z-index: 35;
  display: flex;
  align-items: center;
  transform: translateY(-50%);
  transition: opacity .3s ease;
}
html.se-locked .hs { opacity: 0; pointer-events: none; }

.hs-btn {
  flex: none;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, .3);
  background: rgba(255, 255, 255, .14);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);
  color: #fff;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(4, 8, 16, .28);
  transition: transform .24s cubic-bezier(.23,1,.32,1), background-color .24s ease, border-color .24s ease;
}
.hs-btn:hover { transform: scale(1.06); background: rgba(255, 255, 255, .22); }
.hs[data-open] .hs-btn { border-color: rgba(255, 255, 255, .45); }

.hs-panel {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 0;
  margin-left: 0;
  padding: 0;
  height: 46px;
  border-radius: 23px;
  overflow: hidden;
  opacity: 0;
  border: 1px solid rgba(255, 255, 255, .26);
  background: rgba(10, 13, 20, .42);
  backdrop-filter: blur(16px) saturate(1.2);
  -webkit-backdrop-filter: blur(16px) saturate(1.2);
  transition: width .36s cubic-bezier(.23,1,.32,1), opacity .24s ease, margin-left .36s cubic-bezier(.23,1,.32,1);
}
.hs[data-open] .hs-panel {
  width: min(340px, 62vw);
  margin-left: 10px;
  padding: 0 16px 0 18px;
  opacity: 1;
}
.hs-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: #f2f4f8;
  font: inherit;
  font-size: 14px;
}
.hs-input::placeholder { color: rgba(242, 244, 248, .55); }
.hs-close {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  color: inherit;
  cursor: pointer;
}

.hs-res {
  position: absolute;
  left: 56px;
  top: calc(100% + 10px);
  width: min(360px, 70vw);
  max-height: 52vh;
  overflow-y: auto;
  padding: 6px;
  border-radius: 16px;
  background: rgba(12, 15, 22, .72);
  border: 1px solid rgba(255, 255, 255, .14);
  backdrop-filter: blur(18px) saturate(1.15);
  -webkit-backdrop-filter: blur(18px) saturate(1.15);
  box-shadow: 0 18px 44px -14px rgba(2, 5, 12, .6);
}
.hs-empty { padding: 10px 12px; font-size: 12.5px; color: rgba(240, 243, 248, .6); }
.hs-item {
  display: block;
  padding: 10px 12px;
  border-radius: 11px;
  text-decoration: none;
  color: #eef1f6;
  transition: background-color .16s ease;
}
.hs-item:hover { background: rgba(255, 255, 255, .09); }
.hs-t { display: block; font-size: 13.5px; font-weight: 600; }
.hs-e { display: block; margin-top: 3px; font-size: 12px; line-height: 1.55; opacity: .62; }
.hs-m { display: flex; gap: 8px; margin-top: 5px; font-size: 11px; opacity: .42; }
.hs-m em { font-style: normal; }
`

if (typeof document !== 'undefined' && !document.getElementById('hs-style')) {
  const tag = document.createElement('style')
  tag.id = 'hs-style'
  tag.textContent = CSS
  document.head.appendChild(tag)
}

export default function HomeSearch() {
  const [isHome, setIsHome] = useState(false)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<Hit[]>([])
  const [words, setWords] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsHome(!!document.querySelector('#page-header.full_page'))
  }, [])

  useEffect(() => {
    if (open) window.setTimeout(() => input.current?.focus(), 120)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false)
        setDone(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setDone(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  /* 输入即搜，本地索引很快，给 220ms 防抖 */
  useEffect(() => {
    if (!open) return
    const text = q.trim()
    if (!text) {
      setHits([])
      setDone(false)
      return
    }
    const t = window.setTimeout(async () => {
      try {
        const { hits: list, words: ws } = await search(text, 6)
        setHits(list)
        setWords(ws)
        setDone(true)
      } catch {
        setHits([])
        setDone(true)
      }
    }, 220)
    return () => window.clearTimeout(t)
  }, [q, open])

  if (!isHome) return null

  return (
    <div className="hs" ref={box} data-open={open ? '' : undefined}>
      <button
        type="button"
        className="hs-btn"
        aria-label={open ? '收起搜索' : '搜索'}
        onClick={() => {
          if (open) {
            setOpen(false)
            setDone(false)
          } else {
            setOpen(true)
          }
        }}
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="6.4" />
          <path d="M16 16l4.2 4.2" />
        </svg>
      </button>

      <div className="hs-panel">
        <input
          ref={input}
          className="hs-input"
          value={q}
          placeholder="搜索文章…"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits.length) {
              window.location.href = hits[0].url
            }
          }}
        />
        <button
          type="button"
          className="hs-close"
          aria-label="关闭"
          onClick={() => {
            setOpen(false)
            setDone(false)
          }}
        >
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {open && done ? (
        <div className="hs-res">
          {hits.length === 0 ? (
            <p className="hs-empty">没有匹配「{q.trim()}」的文章</p>
          ) : (
            hits.map((h) => (
              <a
                key={h.url}
                className="hs-item"
                href={h.url}
                onClick={() => {
                  setOpen(false)
                  setDone(false)
                }}
              >
                <span className="hs-t">{h.title || '(无标题)'}</span>
                {h.excerpt ? <span className="hs-e">{snippet(h.excerpt, words)}</span> : null}
                <span className="hs-m">
                  {h.date ? <em>{h.date.slice(0, 10)}</em> : null}
                  {h.tags.slice(0, 2).map((t) => (
                    <em key={t}>#{t}</em>
                  ))}
                </span>
              </a>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
