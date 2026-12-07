/* 站内搜索：MiniSearch（懒加载）+ 构建期索引 /search/index.json
   只在搜索页加载库和索引，别的页面零开销。swup 换页后会重新调用 init。 */
(function () {
  var LIB = '/js/minisearch.umd.js'
  var INDEX = '/search/index.json'
  var miniPromise = null
  var dataPromise = null
  var engine = null

  function loadScript(src) {
    if (window.MiniSearch) return Promise.resolve(window.MiniSearch)
    if (miniPromise) return miniPromise
    miniPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script')
      s.src = src
      s.async = true
      s.onload = function () { resolve(window.MiniSearch) }
      s.onerror = function () { reject(new Error('minisearch load failed')) }
      document.head.appendChild(s)
    })
    return miniPromise
  }

  function loadIndex() {
    if (dataPromise) return dataPromise
    dataPromise = fetch(INDEX, { cache: 'force-cache' }).then(function (r) { return r.json() })
    return dataPromise
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  /* 把命中的词在摘要里标出来 */
  function snippet(text, terms) {
    var lower = text.toLowerCase()
    var at = -1
    for (var i = 0; i < terms.length; i++) {
      var p = lower.indexOf(terms[i].toLowerCase())
      if (p >= 0 && (at < 0 || p < at)) at = p
    }
    if (at < 0) return escapeHtml(text.slice(0, 110)) + (text.length > 110 ? '…' : '')
    var start = Math.max(0, at - 36)
    var piece = text.slice(start, start + 130)
    var out = escapeHtml(piece)
    terms.forEach(function (t) {
      if (t.length < 2) return
      var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi')
      out = out.replace(re, '<mark>$1</mark>')
    })
    return (start > 0 ? '…' : '') + out + (start + 130 < text.length ? '…' : '')
  }

  function render(list, box, terms) {
    if (!list.length) {
      box.innerHTML = '<div class="search-empty">没找到。换个词试试，或者只搜一个字。</div>'
      return
    }
    var html = ''
    for (var i = 0; i < list.length; i++) {
      var r = list[i]
      html += '<a class="search-item" href="' + r.url + '">' +
        '<div class="search-title">' + escapeHtml(r.title) + '</div>' +
        '<div class="search-snippet">' + snippet(r.text, terms) + '</div>' +
        '<div class="search-meta">' + escapeHtml(r.date || '') +
        (r.categories && r.categories.length ? ' · ' + escapeHtml(r.categories.join(' ')) : '') +
        '</div></a>'
    }
    box.innerHTML = html
  }

  function init() {
    var input = document.getElementById('search-input')
    var box = document.getElementById('search-results')
    if (!input || !box || input.dataset.bound === '1') return
    input.dataset.bound = '1'

    var hint = document.getElementById('search-hint')
    var timer = null

    function query() {
      var q = input.value.trim()
      if (!q) {
        box.innerHTML = ''
        if (hint) hint.textContent = '输入关键词，支持多词'
        return
      }
      if (!engine) return
      var terms = q.split(/\s+/).filter(Boolean)
      var hits = engine.search(q, {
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

    Promise.all([loadScript(LIB), loadIndex()]).then(function (res) {
      var MiniSearch = res[0]
      var data = res[1]
      engine = new MiniSearch({
        fields: ['title', 'text', 'tags', 'categories'],
        storeFields: ['title', 'url', 'text', 'date', 'tags', 'categories'],
        searchOptions: { tokenize: function (s) { return s.split(/[\s,，。、；;:：!！?？"“”'‘’()（）]+/).filter(Boolean) } }
      })
      engine.addAll(data)
      if (input.value.trim()) query()
      // 页面带 ?q= 时直接搜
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
