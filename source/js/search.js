/* 站内搜索：MiniSearch（懒加载）+ 构建期索引 /search/index.json
   只在搜索页加载库和索引，别的页面零开销。swup 换页后由 __searchInit 重挂。 */
(function () {
  'use strict'

  var LIB = '/js/minisearch.umd.js'
  var INDEX = '/search/index.json'
  var enginePromise = null

  function loadScript(src) {
    if (window.MiniSearch) return Promise.resolve(window.MiniSearch)
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script')
      s.src = src
      s.async = true
      s.onload = function () { resolve(window.MiniSearch) }
      s.onerror = function () { reject(new Error('minisearch load failed')) }
      document.head.appendChild(s)
    })
  }

  function ensureEngine() {
    if (enginePromise) return enginePromise
    enginePromise = Promise.all([
      loadScript(LIB),
      fetch(INDEX, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
    ]).then(function (res) {
      var MiniSearch = res[0]
      var data = res[1]
      var engine = new MiniSearch({
        fields: ['title', 'text', 'tags', 'categories'],
        storeFields: ['title', 'url', 'text', 'date', 'tags', 'categories'],
        searchOptions: {
          tokenize: function (s) {
            return s.split(/[\s,，。、；;:：!！?？"“”'‘’()（）]+/).filter(Boolean)
          }
        }
      })
      engine.addAll(data)
      return engine
    }).catch(function (err) {
      enginePromise = null
      throw err
    })
    return enginePromise
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }

  /* 单次正则替换高亮命中词，避免多个词互相破坏 <mark> 标签 */
  function snippet(text, terms) {
    var lower = text.toLowerCase()
    var at = -1
    for (var i = 0; i < terms.length; i++) {
      var p = lower.indexOf(terms[i].toLowerCase())
      if (p >= 0 && (at < 0 || p < at)) at = p
    }
    if (at < 0) return escapeHtml(text.slice(0, 110)) + (text.length > 110 ? '…' : '')
    var start = Math.max(0, at - 36)
    var out = escapeHtml(text.slice(start, start + 130))
    var usable = terms.filter(function (t) { return t.length >= 2 }).map(escapeRegExp)
    if (usable.length) {
      out = out.replace(new RegExp('(' + usable.join('|') + ')', 'gi'), '<mark>$1</mark>')
    }
    return (start > 0 ? '…' : '') + out + (start + 130 < text.length ? '…' : '')
  }

  function render(list, box, terms) {
    if (!list.length) {
      box.innerHTML = '<div class="search-empty">没找到。换个词试试，或者只搜一个字。</div>'
      return
    }
    box.innerHTML = list.map(function (r) {
      var cats = r.categories && r.categories.length ? ' / ' + escapeHtml(r.categories.join(' ')) : ''
      return (
        '<a class="search-item" href="' + escapeHtml(r.url) + '">' +
          '<div class="search-title">' + escapeHtml(r.title) + '</div>' +
          '<div class="search-snippet">' + snippet(r.text || '', terms) + '</div>' +
          '<div class="search-meta">' + escapeHtml(r.date || '') + cats + '</div>' +
        '</a>'
      )
    }).join('')
  }

  function init() {
    var input = document.getElementById('search-input')
    var box = document.getElementById('search-results')
    if (!input || !box || input.dataset.bound === '1') return
    input.dataset.bound = '1'

    var hint = document.getElementById('search-hint')
    var timer = null
    var readyEngine = null

    function query() {
      var q = input.value.trim()
      if (!q) {
        box.innerHTML = ''
        if (hint) hint.textContent = '输入关键词，支持多词'
        return
      }
      if (!readyEngine) return
      var terms = q.split(/\s+/).filter(Boolean)
      var hits = readyEngine.search(q, {
        prefix: true,
        fuzzy: 0.2,
        boost: { title: 3, tags: 2, categories: 1.5 },
        combineWith: 'AND'
      })
      if (hint) hint.textContent = hits.length ? hits.length + ' 条结果' : '没有结果'
      render(hits.slice(0, 20), box, terms)
    }

    input.addEventListener('input', function () {
      clearTimeout(timer)
      timer = setTimeout(query, 120)
    })

    ensureEngine().then(function (engine) {
      readyEngine = engine
      if (input.value.trim()) query()
      var m = location.search.match(/[?&]q=([^&]+)/)
      if (m) {
        input.value = decodeURIComponent(m[1].replace(/\+/g, ' '))
        query()
      }
    }).catch(function () {
      if (hint) hint.textContent = '搜索索引加载失败'
    })
  }

  window.__searchInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
