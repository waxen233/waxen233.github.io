/**
 * 《星音回廊》博客顶栏跳转确认弹窗与 0.35s 暗幕过场
 * 正式发行页托管在 itch.io；如后续更换发行地址，仅需替换下方 STAR_CORRIDOR_URL 即可。
 */
(function () {
  'use strict'

  const STAR_CORRIDOR_URL = window.STAR_CORRIDOR_URL || 'https://waxen233.itch.io/star-sound-corridor'

  let modalEl = null
  let curtainEl = null
  let isNavigating = false

  function ensureStyles() {
    if (document.getElementById('sc-portal-style')) return
    const style = document.createElement('style')
    style.id = 'sc-portal-style'
    style.textContent = `
      .sc-portal-mask {
        position: fixed;
        inset: 0;
        z-index: 99980;
        background: rgba(8, 10, 18, 0.72);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }
      .sc-portal-mask.is-open {
        opacity: 1;
        pointer-events: auto;
      }
      .sc-portal-box {
        width: min(390px, 92vw);
        padding: 24px 22px 20px;
        border-radius: 14px;
        background: radial-gradient(circle at 20% 0%, rgba(96, 165, 250, 0.16), rgba(15, 17, 29, 0.94) 58%);
        border: 1px solid rgba(147, 197, 253, 0.34);
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        color: #f4f1ea;
        text-align: center;
        transform: translateY(10px) scale(0.97);
        transition: transform 0.22s ease;
      }
      .sc-portal-mask.is-open .sc-portal-box {
        transform: translateY(0) scale(1);
      }
      .sc-portal-kicker {
        display: inline-block;
        padding: 2px 10px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.14);
        border: 1px solid rgba(56, 189, 248, 0.35);
        color: #7dd3fc;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        margin-bottom: 10px;
      }
      .sc-portal-title {
        margin: 0 0 8px;
        font-size: 17px;
        font-weight: 800;
        line-height: 1.45;
        color: #f8fafc;
      }
      .sc-portal-sub {
        margin: 0 0 18px;
        font-size: 12.5px;
        line-height: 1.55;
        color: #cbd5e1;
      }
      .sc-portal-btns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .sc-portal-btn {
        height: 38px;
        border-radius: 9px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        border: 1px solid transparent;
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .sc-portal-btn:hover {
        transform: translateY(-1px);
        filter: brightness(1.08);
      }
      .sc-portal-btn-stay {
        background: rgba(255, 255, 255, 0.07);
        border-color: rgba(255, 255, 255, 0.18);
        color: #e2e8f0;
      }
      .sc-portal-btn-go {
        background: linear-gradient(90deg, #ff5c93, #f59e0b);
        color: #0b0912;
      }
      .sc-portal-curtain {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: #07080f;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.35s ease;
      }
      .sc-portal-curtain.is-active {
        opacity: 1;
        pointer-events: auto;
      }
    `
    document.head.appendChild(style)
  }

  function ensureModal() {
    ensureStyles()
    if (!modalEl) {
      modalEl = document.createElement('div')
      modalEl.id = 'sc-star-corridor-portal'
      modalEl.className = 'sc-portal-mask'
      modalEl.setAttribute('role', 'dialog')
      modalEl.setAttribute('aria-modal', 'true')
      modalEl.setAttribute('aria-label', '星音回廊跳转确认')
      modalEl.innerHTML = `
        <div class="sc-portal-box">
          <span class="sc-portal-kicker">STAR SOUND CORRIDOR</span>
          <h3 class="sc-portal-title">即将离开博客，踏入《星音回廊》异界星域？</h3>
          <p class="sc-portal-sub">将前往 itch.io 游玩，支持桌面端与手机横屏体验。</p>
          <div class="sc-portal-btns">
            <button type="button" class="sc-portal-btn sc-portal-btn-stay" data-sc-stay>留在博客</button>
            <button type="button" class="sc-portal-btn sc-portal-btn-go" data-sc-go>踏入星域</button>
          </div>
        </div>
      `
      modalEl.addEventListener('click', function (e) {
        if (e.target === modalEl || e.target.closest('[data-sc-stay]')) {
          closeModal()
        } else if (e.target.closest('[data-sc-go]')) {
          enterStarCorridor()
        }
      })
      document.body.appendChild(modalEl)
    }
    if (!curtainEl) {
      curtainEl = document.createElement('div')
      curtainEl.className = 'sc-portal-curtain'
      curtainEl.setAttribute('aria-hidden', 'true')
      document.body.appendChild(curtainEl)
    }
  }

  function openModal() {
    ensureModal()
    isNavigating = false
    requestAnimationFrame(function () {
      if (modalEl) modalEl.classList.add('is-open')
    })
  }

  function closeModal() {
    if (isNavigating) return
    if (modalEl) modalEl.classList.remove('is-open')
  }

  function enterStarCorridor() {
    if (isNavigating) return
    isNavigating = true
    ensureModal()
    if (modalEl) modalEl.classList.remove('is-open')
    if (curtainEl) curtainEl.classList.add('is-active')
    window.setTimeout(function () {
      window.location.href = STAR_CORRIDOR_URL
    }, 350)
  }

  document.addEventListener(
    'click',
    function (e) {
      const link = e.target && e.target.closest ? e.target.closest('a[href*="/play/"]') : null
      if (!link) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      e.stopPropagation()
      openModal()
    },
    true
  )

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalEl && modalEl.classList.contains('is-open')) {
      closeModal()
    }
  })

  window.STAR_CORRIDOR_PORTAL = {
    url: STAR_CORRIDOR_URL,
    open: openModal,
    close: closeModal
  }
})()
