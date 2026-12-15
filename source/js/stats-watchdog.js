/* 访客数的兜底：先等不蒜子，2.5 秒没回就换自己的 GoatCounter
   不蒜子挂在 busuanzi.ibruce.info 上，偶发长时间卡顿，由外层超时兜底。 */
(function () {
  'use strict'

  var IDS = {
    uv: 'busuanzi_value_site_uv',
    pv: 'busuanzi_value_site_pv',
    page: 'busuanzi_value_page_pv'
  }
  var WAIT = 2500
  var FETCH_TIMEOUT = 4000
  var GC_TOTAL = 'https://stats.waxen233.top/counter/TOTAL.json'
  var NOTE = '数据来自 GoatCounter（不蒜子超时）'

  var timer = null
  var upgrading = false

  function node(key) {
    return document.getElementById(IDS[key])
  }

  function blank(el) {
    if (!el) return false
    if (el.querySelector('i')) return true
    return !el.textContent.trim()
  }

  function put(key, value) {
    var el = node(key)
    if (!el || !blank(el) || value == null) return
    el.textContent = String(value)
    el.classList.remove('stats-timeout')
    el.title = NOTE
  }

  function dash() {
    for (var key in IDS) {
      var el = node(key)
      if (el && blank(el)) {
        el.textContent = '\u2014'
        el.classList.add('stats-timeout')
      }
    }
  }

  function fetchWithTimeout(url, ms) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null
    var id = setTimeout(function () { if (ctrl) ctrl.abort() }, ms)
    return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        clearTimeout(id)
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .catch(function (err) {
        clearTimeout(id)
        throw err
      })
  }

  function fallback() {
    if (upgrading) return
    if (!blank(node('uv')) && !blank(node('pv')) && !blank(node('page'))) return
    upgrading = true
    fetchWithTimeout(GC_TOTAL, FETCH_TIMEOUT)
      .then(function (total) {
        /* 单篇浏览 GoatCounter 只记整页加载，经 swup 进来不算，宁可保留 — */
        put('uv', total && total.count)
        put('pv', total && total.count)
        dash()
      })
      .catch(dash)
      .then(function () {
        upgrading = false
      })
  }

  function arm() {
    clearTimeout(timer)
    timer = setTimeout(fallback, WAIT)
  }

  window.__statsWatchdogArm = arm
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm)
  else arm()
})()
