/* 知识库：读取构建时生成的 /docs/data.json，渲染知识库树和当前文档 */
(function () {
  var state = { kbs: [], active: null, loaded: false }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function rootEl() {
    return document.getElementById('docs-app')
  }

  function findDoc(slug) {
    for (var i = 0; i < state.kbs.length; i += 1) {
      var kb = state.kbs[i]
      for (var j = 0; j < kb.docs.length; j += 1) {
        if (kb.docs[j].slug === slug) return { kb: kb, doc: kb.docs[j] }
      }
    }
    return null
  }

  function firstDoc() {
    for (var i = 0; i < state.kbs.length; i += 1) {
      if (state.kbs[i].docs.length) {
        return { kb: state.kbs[i], doc: state.kbs[i].docs[0] }
      }
    }
    return null
  }

  function renderSidebar() {
    return (
      '<aside class="docs-sidebar" aria-label="知识库目录">' +
      state.kbs
        .filter(function (kb) {
          return kb.docs.length
        })
        .map(function (kb) {
          return (
            '<section class="docs-kb">' +
            '<h2 class="docs-kb-title">' + esc(kb.displayName || kb.slug) + '</h2>' +
            kb.docs
              .map(function (doc) {
                var active =
                  state.active && state.active.doc.slug === doc.slug ? ' is-active' : ''
                return (
                  '<a class="docs-nav-link' + active + '" href="#' + esc(doc.slug) +
                  '" data-doc="' + esc(doc.slug) + '">' + esc(doc.title || doc.slug) + '</a>'
                )
              })
              .join('') +
            '</section>'
          )
        })
        .join('') +
      '</aside>'
    )
  }

  function renderArticle() {
    var active = state.active
    if (!active) return ''
    var kb = active.kb
    var doc = active.doc
    return (
      '<main class="docs-main">' +
      '<header class="docs-article-head">' +
      '<p class="docs-kb-label">' + esc(kb.displayName || kb.slug) + '</p>' +
      '<h1 class="docs-title">' + esc(doc.title || doc.slug) + '</h1>' +
      (doc.summary ? '<p class="docs-summary">' + esc(doc.summary) + '</p>' : '') +
      '</header>' +
      '<article class="docs-article">' + String(doc.html || '').replace(/<h1[^>]*>[\s\S]*?<\/h1>/, '') + '</article>' +
      '</main>'
    )
  }

  function render() {
    var root = rootEl()
    if (!root) return
    if (!state.kbs.length) {
      root.innerHTML =
        '<div class="docs-empty">知识库还没有同步。<br>' +
        '在 Halo 的知识库插件里打开「允许匿名阅读」后，构建时会自动生成。</div>'
      return
    }
    if (!state.active) state.active = firstDoc()
    root.innerHTML = renderSidebar() + renderArticle()
    var links = root.querySelectorAll('.docs-nav-link')
    for (var i = 0; i < links.length; i += 1) {
      links[i].addEventListener('click', function (event) {
        event.preventDefault()
        var slug = this.getAttribute('data-doc')
        var found = findDoc(slug)
        if (!found) return
        state.active = found
        if (history.replaceState) history.replaceState(null, '', '#' + slug)
        render()
      })
    }
  }

  async function load() {
    var root = rootEl()
    if (!root) return
    try {
      var res = await fetch('/docs/data.json', { cache: 'no-store' })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      var data = await res.json()
      state.kbs = Array.isArray(data.kbs) ? data.kbs : []
      state.loaded = true
      var slug = decodeURIComponent((location.hash || '').replace(/^#/, ''))
      state.active = (slug && findDoc(slug)) || firstDoc()
      render()
    } catch (error) {
      root.innerHTML =
        '<div class="docs-error">知识库读取失败：' + esc(error.message || error) + '</div>'
    }
  }

  function init() {
    var root = rootEl()
    if (!root) return
    if (state.loaded && state.kbs.length) {
      render()
      return
    }
    load()
  }

  window.__docsInit = init

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})();
