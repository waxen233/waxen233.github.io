import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

type Item = { src: string; alt: string }

const ITEMS: Item[] = [
  { src: '/img/album/meme-1.jpg', alt: '如果你继续反对萝莉控的话，到那时我会杀了你' },
  { src: '/img/album/meme-2.jpg', alt: '我会守护好蔚蓝档案' },
  { src: '/img/album/meme-3.jpg', alt: '我丢雷老谋' },
  { src: '/img/album/meme-4.jpg', alt: '67' },
]

const N = ITEMS.length
const GAP = 'min(46vw, 56vh)'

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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
    setPos(drag.current.pos - dx / 240)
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
    <div className="album" style={{ ['--gap' as string]: GAP }}>
      <div className="album-backdrop" aria-hidden="true">
        {ITEMS.map((item, i) => (
          <img
            key={item.src}
            src={item.src}
            alt=""
            className={i === active ? 'is-on' : ''}
            draggable={false}
          />
        ))}
      </div>
      <div className="album-shade" aria-hidden="true" />

      <header className="album-head">
        <span className="album-name">相册</span>
        <a className="album-return" href="/">返回博客</a>
      </header>

      <div
        className="album-stage"
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="region"
        aria-label="相册，可使用左右方向键、滚轮或拖动切换"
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
                className={`album-card${activeCard ? ' is-active' : ''}`}
                style={{
                  transform: `translate(-50%, -50%) translateX(calc(var(--gap) * ${d})) translateZ(${-abs * 260}px) rotateY(${d * -14}deg) scale(${1 - abs * 0.16})`,
                  opacity: activeCard ? 1 : Math.max(0, 0.34 - abs * 0.08),
                  zIndex: 30 - Math.round(abs),
                  transition: dragging ? 'none' : undefined,
                  pointerEvents: abs > 2.2 ? 'none' : 'auto',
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

      <div className="album-controls">
        <button type="button" className="album-arrow" onClick={() => step(-1)} aria-label="上一张">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className="album-arrow" onClick={() => step(1)} aria-label="下一张">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <p className="album-sr">使用左右方向键、滚轮或拖动切换照片。</p>

      <style>{`
        .album {
          position: fixed;
          inset: 0;
          overflow: hidden;
          background: #05070b;
          color: #f7f2f4;
          font-family: 'Zen Maru Gothic', 'LXGW WenKai Screen', 'PingFang SC', 'Microsoft YaHei', sans-serif;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
        .album-backdrop {
          position: absolute;
          inset: -10%;
          filter: blur(64px) saturate(1.18) brightness(.66);
          transform: scale(1.12);
        }
        .album-backdrop img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transition: opacity .9s ease;
        }
        .album-backdrop img.is-on { opacity: 1; }
        .album-shade {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse at 50% 42%, rgba(4,6,10,.03) 0%, rgba(4,6,10,.46) 62%, #05070b 100%),
            linear-gradient(180deg, rgba(5,7,11,.52), transparent 24%, transparent 66%, rgba(5,7,11,.76));
        }
        .album-head {
          position: fixed;
          z-index: 6;
          top: 0;
          left: 0;
          right: 0;
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          padding: 30px 36px;
          pointer-events: none;
        }
        .album-name {
          font-size: 15px;
          font-weight: 600;
          letter-spacing: .28em;
          color: rgba(255,255,255,.9);
        }
        .album-return {
          pointer-events: auto;
          color: rgba(255,255,255,.64);
          font-size: 13px;
          text-decoration: none;
          letter-spacing: .06em;
          transition: color .2s;
        }
        .album-return:hover { color: rgba(255,255,255,.96); }
        .album-stage {
          position: absolute;
          inset: 0;
          z-index: 3;
          display: grid;
          place-items: center;
          perspective: 1800px;
          touch-action: none;
          cursor: grab;
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 12%, #000 88%, transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0%, #000 12%, #000 88%, transparent 100%);
        }
        .album-stage:active { cursor: grabbing; }
        .album-ring {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
        }
        .album-card {
          position: absolute;
          left: 50%;
          top: 50%;
          width: max-content;
          height: max-content;
          border: 0;
          padding: 0;
          background: transparent;
          transform-style: preserve-3d;
          transition: transform .68s cubic-bezier(.22,.61,.36,1), opacity .45s ease;
          will-change: transform, opacity;
          cursor: pointer;
        }
        .album-card img {
          display: block;
          width: auto;
          height: auto;
          max-width: min(38vw, 54vh);
          max-height: min(64vh, 70vw);
          object-fit: contain;
          border-radius: 3px;
          box-shadow: 0 32px 70px rgba(0,0,0,.5);
          pointer-events: none;
        }
        .album-card.is-active { cursor: grab; }
        .album-card.is-active img {
          max-width: min(52vw, 70vh);
          max-height: min(78vh, 86vw);
        }
        .album-card.is-active:active { cursor: grabbing; }
        .album-card:focus-visible {
          outline: 2px solid rgba(255,255,255,.9);
          outline-offset: 8px;
        }
        .album-controls {
          position: fixed;
          z-index: 6;
          left: 50%;
          bottom: 30px;
          transform: translateX(-50%);
          display: flex;
          gap: 10px;
        }
        .album-arrow {
          appearance: none;
          width: 46px;
          height: 46px;
          border: 0;
          padding: 0;
          background: transparent;
          color: rgba(255,255,255,.62);
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: color .2s, transform .2s;
        }
        .album-arrow:hover { color: rgba(255,255,255,.95); }
        .album-arrow:active { transform: scale(.92); }
        .album-arrow svg { width: 26px; height: 26px; }
        .album-sr {
          position: absolute;
          width: 1px;
          height: 1px;
          margin: -1px;
          padding: 0;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
          border: 0;
        }
        @media (max-width: 700px) {
          .album-head { padding: 22px 22px; }
          .album-name { font-size: 14px; letter-spacing: .22em; }
          .album-return { font-size: 12px; }
          .album-card img { max-width: 78vw; max-height: 64vh; }
          .album-controls { bottom: 20px; }
          .album-backdrop { filter: blur(40px) saturate(1.08) brightness(.38); }
        }
        @media (prefers-reduced-motion: reduce) {
          .album-card, .album-backdrop img { transition-duration: .01ms; }
        }
      `}</style>
    </div>
  )
}
