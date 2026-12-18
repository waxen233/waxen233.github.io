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
  var atmoRafId = null
  var atmoResizeHandler = null
  var blurTicking = false

  function isHome() {
    var p = location.pathname
    return /^\/(?:index\.html|page\/\d+(?:\/(?:index\.html)?)?)?$/.test(p)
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

  function stopAtmoLoop() {
    if (atmoRafId != null) {
      cancelAnimationFrame(atmoRafId)
      atmoRafId = null
    }
    if (atmoResizeHandler) {
      window.removeEventListener('resize', atmoResizeHandler)
      atmoResizeHandler = null
    }
  }

  /* 首页未展开时的暗底氛围：极淡斜落雨丝 + 缓慢旋转的几何星轨细线 */
  function startBackdropAtmo(header) {
    stopAtmoLoop()
    var canvas = document.getElementById('se-atmo')
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.id = 'se-atmo'
      canvas.setAttribute('aria-hidden', 'true')
      header.insertBefore(canvas, header.firstChild)
    }
    canvas.classList.remove('is-hidden')
    var ctx = canvas.getContext('2d')
    if (!ctx) return

    var w = 1
    var h = 1
    var dpr = 1
    var drops = []
    var ripples = []
    for (var i = 0; i < 48; i++) {
      drops.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        len: 14 + Math.random() * 26,
        vy: 120 + Math.random() * 170,
        alpha: 0.06 + Math.random() * 0.14
      })
    }
    for (var j = 0; j < 6; j++) {
      ripples.push({
        nx: 0.1 + Math.random() * 0.8,
        ny: 0.72 + Math.random() * 0.22,
        phase: Math.random() * 4.5
      })
    }

    function fit() {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = header.clientWidth || window.innerWidth
      h = header.clientHeight || window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    atmoResizeHandler = fit
    window.addEventListener('resize', fit)
    fit()

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    var tAcc = 0
    var lastNow = performance.now()

    function renderFrame(dt) {
      tAcc += dt
      ctx.clearRect(0, 0, w, h)

      var cx = w * 0.5
      var cy = h * 0.5
      var baseR = Math.min(w, h) * 0.43

      /* 1. 十字准星细线与角标刻度 */
      ctx.save()
      ctx.strokeStyle = 'rgba(164, 194, 246, 0.075)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cx, 24)
      ctx.lineTo(cx, h - 24)
      ctx.moveTo(24, cy)
      ctx.lineTo(w - 24, cy)
      ctx.stroke()

      /* 2. 三重缓慢反向旋转的几何星轨细环 */
      ctx.translate(cx, cy)
      ctx.save()
      ctx.rotate(tAcc * 0.045)
      ctx.strokeStyle = 'rgba(154, 192, 255, 0.14)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(0, 0, baseR, 0, Math.PI * 2)
      ctx.stroke()
      for (var k = 0; k < 24; k++) {
        var ka = (Math.PI * 2 * k) / 24
        var tick = k % 6 === 0 ? 9 : 4
        ctx.beginPath()
        ctx.moveTo(Math.cos(ka) * (baseR - tick), Math.sin(ka) * (baseR - tick))
        ctx.lineTo(Math.cos(ka) * baseR, Math.sin(ka) * baseR)
        ctx.stroke()
      }
      ctx.restore()

      ctx.save()
      ctx.rotate(-tAcc * 0.065)
      ctx.strokeStyle = 'rgba(242, 174, 202, 0.13)'
      ctx.lineWidth = 1
      ctx.setLineDash([6, 12])
      ctx.beginPath()
      ctx.arc(0, 0, baseR * 1.16, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      /* 轨道星点 */
      var orbs = [
        [0.4, baseR, 'rgba(166, 206, 255, 0.72)'],
        [Math.PI + 0.4, baseR, 'rgba(244, 176, 204, 0.68)'],
        [1.9, baseR * 1.16, 'rgba(244, 176, 204, 0.52)'],
        [Math.PI + 1.9, baseR * 1.16, 'rgba(166, 206, 255, 0.52)']
      ]
      for (var oi = 0; oi < orbs.length; oi++) {
        var oa = orbs[oi][0]
        var or = orbs[oi][1]
        var ox = Math.cos(oa) * or
        var oy = Math.sin(oa) * or
        ctx.fillStyle = orbs[oi][2]
        ctx.beginPath()
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      ctx.save()
      ctx.rotate(tAcc * 0.025)
      ctx.strokeStyle = 'rgba(154, 192, 255, 0.08)'
      ctx.beginPath()
      ctx.arc(0, 0, baseR * 1.32, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
      ctx.restore()

      /* 3. 极淡斜落雨丝 */
      ctx.lineWidth = 1
      for (var di = 0; di < drops.length; di++) {
        var d = drops[di]
        d.y += d.vy * dt
        d.x -= d.vy * 0.16 * dt
        if (d.y > h + 30) {
          d.y = -30
          d.x = Math.random() * (w + 220)
        }
        ctx.strokeStyle = 'rgba(182, 210, 255, ' + d.alpha.toFixed(3) + ')'
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x - d.len * 0.16, d.y + d.len)
        ctx.stroke()
      }

      /* 4. 暗底微弱水波细环 */
      for (var ri = 0; ri < ripples.length; ri++) {
        var rp = ripples[ri]
        var ph = (tAcc + rp.phase) % 4.5
        if (ph < 1.8) {
          var f = ph / 1.8
          ctx.strokeStyle = 'rgba(176, 206, 255, ' + ((1 - f) * 0.13).toFixed(3) + ')'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.ellipse(rp.nx * w, rp.ny * h, 6 + f * 32, 2.5 + f * 12, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }

    if (reduce) {
      renderFrame(0)
      return
    }

    function tick(now) {
      if (!canvas.isConnected) {
        stopAtmoLoop()
        return
      }
      var dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000))
      lastNow = now
      if (!document.hidden) renderFrame(dt)
      atmoRafId = requestAnimationFrame(tick)
    }
    atmoRafId = requestAnimationFrame(tick)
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
    if (!seen()) {
      lock()
      startBackdropAtmo(header)
    }

    /* ---------- 5. 点一下 → 慢慢撑满 ---------- */
    var expanded = false
    function expand() {
      if (expanded) return
      expanded = true
      frameEl.classList.add('se-expanded')
      if (hintEl) hintEl.classList.add('hide')
      var atmoEl = document.getElementById('se-atmo')
      if (atmoEl) atmoEl.classList.add('is-hidden')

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
            stopAtmoLoop()
            unlock()
            markSeen()
          }
        }
        requestAnimationFrame(step)
      } catch (err) {
        stopAtmoLoop()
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
  window.__seDestroy = function () {
    stopTypeLoop()
    stopAtmoLoop()
  }

  if (document.readyState !== 'loading') boot()
  else document.addEventListener('DOMContentLoaded', boot)
})()
