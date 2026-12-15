/* 首屏：视频 + 打字 + 点一下撑满全屏
   跑在 Butterfly 的 #page-header 上，只在首页生效。
   参数集中在 SE 里，改数字就能调手感。 */
(function () {
  'use strict'

  var TITLE = '迷茫着，也依然向前'
  var TXT = '迷途之子'
  var T0 = 0.3
  var DUR = 1.6
  var CYCLE = 7
  var SEEN_KEY = 'se-entered'

  var SE = {
    startWidth: 42,
    startHeight: 58,
    startRadius: 24,
    endRadius: 0,
    mediaZoom: 1.35,
    duration: 1400,
    scrim: 0.45
  }

  var typeRafId = null
  var blurTicking = false

  function isHome() {
    var p = location.pathname
    return p === '/' || /\/index\.html$/.test(p)
  }

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v
  }

  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a || 1e-6), 0, 1)
    return t * t * (3 - 2 * t)
  }

  function seen() {
    try { return sessionStorage.getItem(SEEN_KEY) === '1' } catch (e) { return false }
  }

  function markSeen() {
    try { sessionStorage.setItem(SEEN_KEY, '1') } catch (e) {}
  }

  function stopTypeLoop() {
    if (typeRafId != null) {
      cancelAnimationFrame(typeRafId)
      typeRafId = null
    }
  }

  function boot() {
    if (!isHome()) return
    var header = document.getElementById('page-header')
    if (!header) return

    /* ---------- 1. 视频 ---------- */
    var video = document.getElementById('hero-video')
    if (!video) {
      video = document.createElement('video')
      video.id = 'hero-video'
      video.src = '/video/hero.mp4'
      video.poster = '/img/hero-poster.jpg'
      video.autoplay = true
      video.loop = true
      video.muted = true
      video.playsInline = true
      video.preload = 'auto'
      video.setAttribute('muted', '')
      video.setAttribute('playsinline', '')
      video.setAttribute('webkit-playsinline', '')
      video.addEventListener('canplay', function () {
        video.classList.add('ready')
      }, { once: true })
    }

    /* ---------- 2. 结构 ---------- */
    if (!document.getElementById('se-frame')) {
      var frame = document.createElement('div')
      frame.id = 'se-frame'
      var scrim = document.createElement('div')
      scrim.id = 'se-scrim'
      frame.appendChild(video)
      frame.appendChild(scrim)
      header.insertBefore(frame, header.firstChild)

      var plate = document.getElementById('se-plate')
      if (plate && plate.parentNode) plate.parentNode.removeChild(plate)

      var hint = document.createElement('div')
      hint.id = 'se-hint'
      hint.textContent = '点一下展开'
      header.appendChild(hint)
    }

    var frameEl = document.getElementById('se-frame')
    var scrimEl = document.getElementById('se-scrim')
    var hintEl = document.getElementById('se-hint')
    var siteInfo = document.getElementById('site-info')
    var siteTitle = document.getElementById('site-title')
    var sub = document.getElementById('subtitle')

    /* ---------- 3. 标题 ---------- */
    if (siteTitle) siteTitle.textContent = TITLE

    /* ---------- 4. 帧绘制 ---------- */
    function apply(p) {
      var e = smoothstep(0, 1, p)
      var w = SE.startWidth + (100 - SE.startWidth) * e
      var h = SE.startHeight + (100 - SE.startHeight) * e
      var ix = Math.max(0, (100 - w) / 2)
      var iy = Math.max(0, (100 - h) / 2)
      var r = SE.startRadius + (SE.endRadius - SE.startRadius) * e

      frameEl.style.clipPath =
        'inset(' + iy + '% ' + ix + '% ' + iy + '% ' + ix + '% round ' + r + 'px)'
      video.style.transform = 'scale(' + (SE.mediaZoom + (1 - SE.mediaZoom) * e) + ')'
      if (scrimEl) scrimEl.style.opacity = SE.scrim * e

      if (siteInfo) {
        var out = smoothstep(0.25, 0.75, p)
        siteInfo.style.opacity = 1 - out
        siteInfo.style.transform = 'translate3d(0,' + -24 * out + 'px,0)'
      }
    }

    apply(0)

    /* ---------- 进站锁：只在本次会话第一次打开时出现 ---------- */
    var root = document.documentElement
    function lock() {
      root.classList.add('se-locked')
      window.scrollTo(0, 0)
    }
    function unlock() {
      root.classList.remove('se-locked')
    }
    if (!seen()) lock()

    /* ---------- 5. 点一下 → 慢慢撑满 ---------- */
    var expanded = false
    function expand() {
      if (expanded) return
      expanded = true
      frameEl.classList.add('se-expanded')
      if (hintEl) hintEl.classList.add('hide')

      try {
        var t0 = 0
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        var dur = reduce ? 1 : SE.duration

        function step(now) {
          if (!t0) t0 = now
          var p = clamp((now - t0) / dur, 0, 1)
          var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
          apply(e)
          if (p < 1) {
            requestAnimationFrame(step)
          } else {
            unlock()
            markSeen()
          }
        }
        requestAnimationFrame(step)
      } catch (err) {
        unlock()
      }
    }

    if (seen()) {
      expanded = true
      frameEl.classList.add('se-expanded')
      if (hintEl) hintEl.classList.add('hide')
      apply(1)
      unlock()
    }

    if (header.dataset.seBound !== '1') {
      header.dataset.seBound = '1'
      header.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('#nav')) return
        expand()
      })
    }

    /* ---------- 6. 打字（跟视频时间轴走，离开首页或隐藏时自动停止） ---------- */
    stopTypeLoop()
    function typeTick() {
      if (!sub || !video || !sub.isConnected || !video.isConnected) {
        typeRafId = null
        return
      }
      if (!document.hidden && !video.paused) {
        var t = video.currentTime % CYCLE
        var n = Math.floor((t - T0) / (DUR / TXT.length)) + 1
        n = clamp(n, 0, TXT.length)
        var s = TXT.slice(0, n)
        if (sub.textContent !== s) sub.textContent = s
      }
      typeRafId = requestAnimationFrame(typeTick)
    }
    if (sub && video) typeRafId = requestAnimationFrame(typeTick)

    sceneBlur()
  }

  /* 背景虚化：按滚动深度 8% -> 95% 屏高渐进糊到 16px，糊过一半暂停视频省显卡 */
  function sceneBlur() {
    var frameEl = document.getElementById('se-frame')
    if (!frameEl) return
    var heroVideo = document.getElementById('hero-video')
    var y = window.pageYOffset || document.documentElement.scrollTop
    var vh = window.innerHeight || 1

    if (!window.__swup) {
      document.documentElement.classList.toggle('se-scrolled', y > 40)
    }

    var p = clamp((y - vh * 0.08) / (vh * 0.87), 0, 1)
    var v = 'blur(' + (p * 16).toFixed(2) + 'px)'
    frameEl.style.webkitFilter = v
    frameEl.style.filter = v

    if (heroVideo) {
      if (p > 0.55 && !heroVideo.paused) heroVideo.pause()
      else if (p < 0.35 && heroVideo.paused && !window.__seUserPaused) {
        var pr = heroVideo.play()
        if (pr && pr.catch) pr.catch(function () {})
      }
    }
  }

  function scheduleBlur() {
    if (blurTicking) return
    blurTicking = true
    requestAnimationFrame(function () {
      blurTicking = false
      sceneBlur()
    })
  }

  /* 若未启用 swup，仍保证首页导航移到 body 下，避免被固定首屏遮挡 */
  var navEl = document.getElementById('nav')
  if (navEl && document.querySelector('#page-header.full_page') && navEl.parentNode !== document.body) {
    document.body.appendChild(navEl)
  }

  window.addEventListener('scroll', scheduleBlur, { passive: true })
  window.addEventListener('resize', scheduleBlur)

  window.__seReinit = function () {
    if (document.getElementById('se-frame')) return
    boot()
  }
  window.__seDestroy = stopTypeLoop

  if (document.readyState !== 'loading') boot()
  else document.addEventListener('DOMContentLoaded', boot)
})()
