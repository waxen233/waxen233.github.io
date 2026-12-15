/* 导航栏「日/夜」按钮：
   - 复用 Butterfly 的 #darkmode 切换逻辑与本地存储
   - 支持 View Transitions API 时执行「晨昏斜扫」转场：
     入夜从右上斜压向左下，破晓从左下斜推向右上，并配极细微光边与图标微动效 */
(function () {
  'use strict'

  var observer = null
  var transitioning = false

  var ICON_MOON =
    '<svg class="nd-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z"/>' +
    '</svg>'

  var ICON_SUN =
    '<svg class="nd-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
      '<circle cx="12" cy="12" r="4"/>' +
      '<path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/>' +
    '</svg>'

  function isDark() {
    var de = document.documentElement
    return de.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark')
  }

  function paint(animate) {
    var a = document.getElementById('nav-darkmode')
    if (!a) return
    var nextMode = isDark() ? 'dark' : 'light'
    if (!animate && a.dataset.mode === nextMode) return
    a.dataset.mode = nextMode
    a.innerHTML = nextMode === 'dark' ? ICON_MOON : ICON_SUN
    if (animate) {
      var svg = a.querySelector('.nd-icon')
      if (svg) {
        svg.classList.add('is-pop')
        setTimeout(function () { svg.classList.remove('is-pop') }, 460)
      }
    }
  }

  function ensureSeam() {
    var el = document.getElementById('theme-seam')
    if (el) return el
    el = document.createElement('div')
    el.id = 'theme-seam'
    el.setAttribute('aria-hidden', 'true')
    document.body.appendChild(el)
    return el
  }

  function toggleButterflyTheme() {
    var src = document.getElementById('darkmode')
    if (src) src.click()
  }

  function triggerSwitch() {
    if (transitioning) return
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || typeof document.startViewTransition !== 'function') {
      toggleButterflyTheme()
      paint(true)
      setTimeout(function () { paint(false) }, 60)
      return
    }

    var toDark = !isDark()
    var root = document.documentElement
    var seam = ensureSeam()
    /* 让微光带倾斜角与 polygon 的 22% 水平斜切在任意屏宽/比例下严格重合 */
    var skewDeg = (Math.atan2(0.22 * window.innerWidth, window.innerHeight || 1) * 180 / Math.PI).toFixed(3)

    transitioning = true
    root.style.setProperty('--vt-skew', skewDeg + 'deg')
    root.classList.add('theme-vt', toDark ? 'vt-to-dark' : 'vt-to-light')

    var cleanup = function () {
      root.classList.remove('theme-vt', 'vt-to-dark', 'vt-to-light')
      seam.className = ''
      transitioning = false
      paint(false)
    }

    try {
      var vt = document.startViewTransition(function () {
        seam.className = toDark ? 'is-dark' : 'is-light'
        toggleButterflyTheme()
        paint(true)
      })
      vt.finished.then(cleanup, cleanup)
    } catch (err) {
      cleanup()
      toggleButterflyTheme()
      paint(true)
    }
  }

  function build() {
    if (document.getElementById('nav-darkmode')) {
      paint(false)
      return
    }
    var menus = document.getElementById('menus')
    if (!menus) return

    var a = document.createElement('a')
    a.id = 'nav-darkmode'
    a.className = 'nav-darkmode'
    a.href = 'javascript:void(0)'
    a.title = '日间 / 夜间模式'
    a.setAttribute('aria-label', '日间或夜间模式切换')
    a.addEventListener('click', function (e) {
      e.preventDefault()
      triggerSwitch()
    })
    menus.appendChild(a)
    paint(false)

    if (!observer) {
      observer = new MutationObserver(function () {
        if (!transitioning) paint(false)
      })
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'class']
      })
    }
  }

  window.__ndInit = build
  if (document.readyState !== 'loading') build()
  else document.addEventListener('DOMContentLoaded', build)
})()
