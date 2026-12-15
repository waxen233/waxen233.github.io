/* 站内跳转不整页刷新：swup 4 只替换 #body-wrap
   播放器、侧栏、右侧悬浮按钮都在 #body-wrap 外面，换页时不会重启。
   导航条统一搬到 body 下（换页不被替换，也不受 #page-header 层叠影响）。 */
(function () {
  'use strict'
  if (!window.Swup) return

  var TWIKOO_ENV = 'https://waline.waxen233.top'
  var TWIKOO_CDNS = [
    'https://registry.npmmirror.com/twikoo/2.0.20/files/dist/twikoo.min.js',
    'https://cdn.jsdelivr.net/npm/twikoo@2.0.20/dist/twikoo.min.js'
  ]
  var PAGE_HOOKS = [
    '__seReinit',
    '__smInit',
    '__ctInit',
    '__aboutTechInit',
    '__awInit',
    '__mottoInit',
    '__momentsInit',
    '__linksInit',
    '__searchInit',
    '__game2048Init',
    '__albumLinksInit',
    '__nmInit',
    '__ndInit',
    '__statsWatchdogArm'
  ]

  function isHome() {
    var p = location.pathname
    return p === '/' || /\/index\.html$/.test(p)
  }

  function runHook(name) {
    var fn = window[name]
    if (typeof fn !== 'function') return
    try {
      fn()
    } catch (err) {
      console.warn('[swup] hook failed:', name, err)
    }
  }

  /* 全站把 #nav 钉在 body 下：进来一份新的就扔掉旧的，保证只有一个 */
  function syncNav() {
    var fresh = document.querySelector('#body-wrap #nav')
    var kept = document.querySelector('body > #nav')
    if (fresh && kept) fresh.parentNode.removeChild(fresh)
    else if (fresh) document.body.appendChild(fresh)
  }

  /* 滚动时导航条收起/滑出 + 加磨砂底（全站唯一滚动导航控制器） */
  var lastY = window.pageYOffset || 0
  var scrollTicking = false
  function onScroll() {
    var nav = document.querySelector('body > #nav')
    if (!nav) return
    var y = window.pageYOffset || document.documentElement.scrollTop
    var root = document.documentElement
    if (y < 40) {
      nav.classList.remove('nav-hide')
      root.classList.remove('se-scrolled')
    } else {
      root.classList.add('se-scrolled')
      if (y > lastY + 4) nav.classList.add('nav-hide')
      else if (y < lastY - 4) nav.classList.remove('nav-hide')
    }
    lastY = y
  }
  function scheduleScroll() {
    if (scrollTicking) return
    scrollTicking = true
    requestAnimationFrame(function () {
      scrollTicking = false
      onScroll()
    })
  }

  /* 顶部加载进度条：切页时跑一次 */
  var bar = null
  var barTimer = null
  var barHideTimer = null
  function makeBar() {
    if (bar) return bar
    bar = document.createElement('div')
    bar.id = 'swup-progress'
    bar.setAttribute('aria-hidden', 'true')
    bar.innerHTML = '<i></i>'
    document.body.appendChild(bar)
    return bar
  }
  function barStart() {
    var el = makeBar()
    clearInterval(barTimer)
    clearTimeout(barHideTimer)
    el.classList.add('is-on')
    el.classList.remove('is-done')
    el.style.setProperty('--p', '0%')
    requestAnimationFrame(function () {
      el.style.setProperty('--p', '14%')
    })
    var v = 14
    barTimer = setInterval(function () {
      v += (92 - v) * 0.12
      el.style.setProperty('--p', v.toFixed(1) + '%')
    }, 180)
  }
  function barSettle() {
    var el = makeBar()
    clearInterval(barTimer)
    el.style.setProperty('--p', '92%')
  }
  function barDone() {
    var el = makeBar()
    clearInterval(barTimer)
    el.style.setProperty('--p', '100%')
    el.classList.add('is-done')
    barHideTimer = setTimeout(function () {
      el.classList.remove('is-on', 'is-done')
      el.style.setProperty('--p', '0%')
    }, 260)
  }

  /* 右栏两张小卡（此刻 / 拾句）在换页时先摘下来，换完再插回去，避免闪烁与重复请求 */
  var asideKeep = []
  function detachAside() {
    asideKeep = []
    ;['aw-now', 'aw-quote'].forEach(function (id) {
      var el = document.getElementById(id)
      if (el && el.parentNode) {
        asideKeep.push(el)
        el.parentNode.removeChild(el)
      }
    })
  }
  function restoreAside() {
    if (!asideKeep.length) return
    var aside = document.getElementById('aside-content')
    if (!aside) {
      asideKeep = []
      return
    }
    var host = aside.querySelector('.sticky_layout') || aside
    asideKeep.forEach(function (el) { host.appendChild(el) })
    asideKeep = []
  }

  /* 按顺序加载 Twikoo 2.0.20（单次并发去重，失败自动切备用源） */
  var twikooPromise = null
  function ensureTwikoo() {
    if (window.twikoo && typeof window.twikoo.init === 'function') {
      return Promise.resolve(window.twikoo)
    }
    if (twikooPromise) return twikooPromise
    var idx = 0
    function tryNext() {
      if (window.twikoo && typeof window.twikoo.init === 'function') {
        return Promise.resolve(window.twikoo)
      }
      if (idx >= TWIKOO_CDNS.length) {
        twikooPromise = null
        return Promise.reject(new Error('twikoo load failed'))
      }
      var src = TWIKOO_CDNS[idx++]
      return new Promise(function (resolve, reject) {
        var s = document.createElement('script')
        s.src = src
        s.async = true
        s.onload = function () {
          if (window.twikoo && typeof window.twikoo.init === 'function') resolve(window.twikoo)
          else reject(new Error('twikoo missing'))
        }
        s.onerror = function () { reject(new Error('script error')) }
        document.head.appendChild(s)
      }).catch(tryNext)
    }
    twikooPromise = tryNext()
    return twikooPromise
  }

  /* 补拉评论区（兼容首次直达和 swup 换页，避免首次进入空白） */
  function reloadTwikoo(attempt) {
    attempt = attempt || 0
    var wrap = document.getElementById('twikoo-wrap')
    if (!wrap) return
    if (wrap.querySelector('.tk-comments') || wrap.dataset.twikooLoading === '1') return

    wrap.dataset.twikooLoading = '1'
    var targetPath = location.pathname
    ensureTwikoo()
      .then(function (tw) {
        var current = document.getElementById('twikoo-wrap')
        if (!current || current !== wrap || current.querySelector('.tk-comments')) return
        current.innerHTML = ''
        return Promise.resolve(
          tw.init({
            el: current,
            envId: TWIKOO_ENV,
            path: targetPath,
            onCommentLoaded: function () {
              if (window.btf && window.btf.loadLightbox) {
                window.btf.loadLightbox(document.querySelectorAll('#twikoo .tk-content img:not(.tk-owo-emotion)'))
              }
            }
          })
        ).then(function () {
          var countEl = document.getElementById('twikoo-count')
          if (countEl && typeof tw.getCommentsCount === 'function') {
            tw.getCommentsCount({
              envId: TWIKOO_ENV,
              region: '',
              urls: [targetPath],
              includeReply: false
            }).then(function (res) {
              if (res && res[0] && countEl.isConnected) countEl.textContent = res[0].count
            }).catch(function () {})
          }
        })
      })
      .catch(function () {
        if (attempt < 2) {
          setTimeout(function () { reloadTwikoo(attempt + 1) }, 500 * (attempt + 1))
        }
      })
      .then(function () {
        wrap.dataset.twikooLoading = '0'
      })
  }

  function mountWidgets() {
    if (!window.Widgets) return
    document.querySelectorAll('[data-widget]').forEach(function (el) {
      if (el.dataset.widgetMounted === '1') return
      try {
        if (window.Widgets.mount(el)) el.dataset.widgetMounted = '1'
      } catch (err) {
        console.warn('[widgets] remount failed:', err)
      }
    })
  }

  function reinit() {
    runHook('__game2048Destroy')
    if (!isHome()) runHook('__seDestroy')
    syncNav()
    restoreAside()

    var seen = false
    try { seen = sessionStorage.getItem('se-entered') === '1' } catch (e) {}

    if (isHome()) {
      if (!seen && !document.getElementById('se-frame') && !document.getElementById('se-plate')) {
        var plate = document.createElement('div')
        plate.id = 'se-plate'
        plate.setAttribute('aria-hidden', 'true')
        plate.innerHTML = '<img src="/img/hero-poster.jpg" alt="">'
        document.body.appendChild(plate)
      }
      document.documentElement.classList.toggle('se-locked', !seen)
    } else {
      document.documentElement.classList.remove('se-locked')
    }

    PAGE_HOOKS.forEach(runHook)
    mountWidgets()

    window.scrollTo(0, 0)
    lastY = 0
    onScroll()
    setTimeout(function () { reloadTwikoo(0) }, 60)
    window.dispatchEvent(new Event('resize'))
  }

  function start() {
    syncNav()
    window.addEventListener('scroll', scheduleScroll, { passive: true })

    var swup = new window.Swup({
      containers: ['#body-wrap'],
      animationSelector: '#body-wrap',
      cache: true
    })
    /* 预取：链接进入视口或鼠标悬停就提前抓下一页，配合 cache 点开是瞬时的 */
    if (window.SwupPreloadPlugin) {
      swup.use(new window.SwupPreloadPlugin({
        preloadVisibleLinks: true,
        preloadHoveredLinks: true,
        preloadInitialPage: false
      }))
    }
    window.__swup = swup
    swup.hooks.on('visit:start', barStart)
    swup.hooks.on('visit:start', detachAside)
    swup.hooks.on('content:replace', barSettle)
    swup.hooks.on('page:view', function () {
      barDone()
      reinit()
    })
    onScroll()

    /* 首次直达文章/留言页时，若主题内置脚本漏挂载 Twikoo，延迟补挂一次 */
    setTimeout(function () { reloadTwikoo(0) }, 900)
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
  else start()
})()
