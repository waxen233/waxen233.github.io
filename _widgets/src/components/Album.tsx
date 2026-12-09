import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

type Item = { src: string; alt: string; caption: string }

const ITEMS: Item[] = [
  {
    src: '/img/album/meme-1.jpg',
    alt: '如果你继续反对萝莉控的话，到那时我会杀了你',
    caption: '眼镜男',
  },
  {
    src: '/img/album/meme-2.jpg',
    alt: '我会守护好蔚蓝档案',
    caption: '守护蔚蓝档案',
  },
  {
    src: '/img/album/meme-3.jpg',
    alt: '我丢雷老谋',
    caption: '我丢雷老谋',
  },
  {
    src: '/img/album/meme-4.jpg',
    alt: '67',
    caption: '67',
  },
]

const N = ITEMS.length

function wrapDelta(raw: number) {
  return ((((raw + N / 2) % N) + N) % N) - N / 2
}

export default function Album() {
  const [pos, setPos] = useState(0)
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ x: 0, pos: 0, active: false, moved: false })

  const active = ((Math.round(pos) % N) + N) % N

  function go(i: number) {
    setPos((p) => {
      const current = Math.round(p)
      return i + Math.round((current - i) / N) * N
    })
  }

  function step(dir: number) {
    setPos((p) => p + dir)
  }

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      step(e.deltaY > 0 ? 1 : -1)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, pos, active: true, moved: false }
    setDragging(true)
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return
    const dx = e.clientX - drag.current.x
    if (Math.abs(dx) > 4) drag.current.moved = true
    setPos(drag.current.pos - dx / 180)
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return
    drag.current.active = false
    setDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    setPos((p) => Math.round(p))
  }

  return (
    <div className="album-shell">
      <style>{`
        body:has(.album-shell) #page-header.not-home-page { height: 250px; }
        body:has(.album-shell) #page-header #page-site-info { top: 148px; }
        .album-shell {
          --album-ink: #17121a;
          position: relative;
          overflow: hidden;
          border-radius: 26px;
          padding: 20px 18px 22px;
          background:
            radial-gradient(120% 100% at 50% 0%, rgba(238,146,173,.20), transparent 58%),
            linear-gradient(160deg, #0b0e14 0%, #14161e 55%, #0b0e14 100%);
          box-shadow: 0 20px 60px rgba(5, 8, 14, .32), inset 0 1px 0 rgba(255,255,255,.10);
          color: #f8f1f3;
          user-select: none;
        }
        .album-shell::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: .22;
          background-image: radial-gradient(rgba(255,255,255,.35) .6px, transparent .6px);
          background-size: 4px 4px;
          mix-blend-mode: soft-light;
        }
        .album-stage {
          position: relative;
          height: 320px;
          perspective: 1200px;
          touch-action: none;
          cursor: grab;
        }
        .album-stage:active { cursor: grabbing; }
        .album-ring {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
        }
        .album-card {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 200px;
          height: 244px;
          margin: -122px 0 0 -100px;
          border: 0;
          padding: 0;
          border-radius: 18px;
          overflow: hidden;
          background: #0d1017;
          font: inherit;
          box-shadow: 0 22px 48px rgba(0,0,0,.38), 0 0 0 1px rgba(255,255,255,.14);
          transform-style: preserve-3d;
          transition: transform .62s cubic-bezier(.22,.61,.36,1), opacity .45s ease, filter .45s ease;
          will-change: transform, opacity;
        }
        .album-card img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: contain;
          background: #0d1017;
          pointer-events: none;
        }
        .album-card::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,.12);
          pointer-events: none;
        }
        .album-card.is-active {
          box-shadow: 0 28px 64px rgba(0,0,0,.46), 0 0 0 1px rgba(247,196,214,.42);
        }
        .album-card.is-side { filter: saturate(.9) brightness(.82); }
        .album-card.is-back { filter: saturate(.75) brightness(.64); }
        .album-ui {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 4px 6px 0;
        }
        .album-meta { min-width: 0; }
        .album-count {
          margin: 0;
          color: rgba(255,255,255,.56);
          font: 600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: .14em;
        }
        .album-caption {
          margin: 5px 0 0;
          font-size: 15px;
          font-weight: 650;
          letter-spacing: .01em;
          color: #fbf3f5;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .album-alt {
          margin: 4px 0 0;
          font-size: 12px;
          line-height: 1.55;
          color: rgba(255,255,255,.52);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .album-nav { display: flex; gap: 8px; flex: none; }
        .album-btn {
          appearance: none;
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,.16);
          background: rgba(255,255,255,.06);
          color: #f8eef1;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: background .2s, transform .2s, border-color .2s;
        }
        .album-btn:hover { background: rgba(255,255,255,.14); border-color: rgba(247,196,214,.48); }
        .album-btn:active { transform: scale(.94); }
        .album-btn svg { width: 16px; height: 16px; }
        .album-hint {
          margin: 9px 0 0;
          color: rgba(255,255,255,.38);
          font-size: 11px;
          letter-spacing: .02em;
          text-align: right;
        }
        @media (max-width: 700px) {
          body:has(.album-shell) #page-header.not-home-page { height: 200px; }
          body:has(.album-shell) #page-header #page-site-info { top: 108px; }
          .album-shell { padding: 14px 12px 16px; border-radius: 20px; }
          .album-stage { height: 260px; }
          .album-card { width: 156px; height: 196px; margin: -98px 0 0 -78px; }
          .album-ui { align-items: flex-end; }
          .album-alt { display: none; }
          .album-caption { font-size: 14px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .album-card { transition-duration: .01ms; }
        }
      `}</style>

      <div
        className="album-stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="region"
        aria-label="相册，拖动或滚轮切换"
      >
        <div className="album-ring">
          {ITEMS.map((item, i) => {
            const d = wrapDelta(i - pos)
            const abs = Math.abs(d)
            const activeCard = abs < 0.45
            return (
              <button
                type="button"
                key={item.src}
                className={`album-card${activeCard ? ' is-active' : ''}${abs > 1.4 ? ' is-back' : abs > 0.8 ? ' is-side' : ''}`}
                style={{
                  transform: `translateX(${d * 188}px) translateZ(${-abs * 170}px) rotateY(${d * -22}deg) scale(${1 - abs * 0.13})`,
                  opacity: activeCard ? 1 : Math.max(0, 0.82 - abs * 0.26),
                  zIndex: 20 - Math.round(abs),
                  transition: dragging ? 'none' : undefined,
                  cursor: activeCard ? 'grab' : 'pointer',
                }}
                onClick={() => {
                  if (drag.current.moved) {
                    drag.current.moved = false
                    return
                  }
                  go(i)
                }}
                aria-label={item.alt}
              >
                <img src={item.src} alt={item.alt} draggable={false} />
              </button>
            )
          })}
        </div>
      </div>

      <div className="album-ui">
        <div className="album-meta">
          <p className="album-count">
            {String(active + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
          </p>
          <p className="album-caption">{ITEMS[active].caption}</p>
          <p className="album-alt">{ITEMS[active].alt}</p>
        </div>
        <div className="album-nav">
          <button type="button" className="album-btn" onClick={() => step(-1)} aria-label="上一张">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="album-btn" onClick={() => step(1)} aria-label="下一张">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <p className="album-hint">拖动 / 滚轮 / 点两侧切换</p>
    </div>
  )
}
