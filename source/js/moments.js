/* 瞬间：Halo moments API 的构建期快照 /moments/data.json
   只在 /moments/ 页面渲染；swup 换页后会重新调用 __momentsInit。 */
(function () {
  var DATA = '/moments/data.json'

  function pad(n) {
    return n < 10 ? '0' + n : String(n)
  }

  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  }

  function timeLabel(iso) {
    var d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    var now = new Date()
    var days = Math.round((startOfDay(now) - startOfDay(d)) / 86400000)
    var hm = pad(d.getHours()) + ':' + pad(d.getMinutes())
    if (days === 0) return '今天 ' + hm
    if (days === 1) return '昨天 ' + hm
    if (days > 1 && days < 7) return days + ' 天前'
    if (d.getFullYear() === now.getFullYear()) {
      return d.getMonth() + 1 + ' 月 ' + d.getDate() + ' 日'
    }
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'
  }

  function fullTime(iso) {
    var d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function render(items) {
    var app = document.getElementById('moments-app')
    if (!app) return
    if (!items.length) {
      app.innerHTML = '<div class="moments-empty">还没有瞬间。以后随手记下的东西会出现在这里。</div>'
      return
    }

    var html = ''
    for (var i = 0; i < items.length; i++) {
      var item = items[i]
      var tags = ''
      if (item.tags && item.tags.length) {
        tags = '<div class="moment-tags">' + item.tags.map(function (tag) {
          return '<span class="moment-tag">#' + escapeHtml(tag) + '</span>'
        }).join('') + '</div>'
      }
      html += '<article class="moment">' +
        '<div class="moment-date" title="' + escapeHtml(fullTime(item.time)) + '">' +
        escapeHtml(timeLabel(item.time)) + '</div>' +
        '<div class="moment-body">' + (item.html || '') + '</div>' +
        tags +
        '</article>'
    }
    app.innerHTML = html

    /* Halo 站内链接/外链在新标签打开，别把读者带离博客 */
    app.querySelectorAll('.moment-body a').forEach(function (a) {
      var href = a.getAttribute('href') || ''
      if (!href || href.charAt(0) === '#') return
      try {
        var url = new URL(href, location.href)
        if (url.hostname !== location.hostname) {
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
        }
      } catch (e) {}
    })
  }

  function init() {
    var app = document.getElementById('moments-app')
    if (!app || app.dataset.loaded === '1') return
    app.dataset.loaded = '1'

    fetch(DATA + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.json()
      })
      .then(function (data) {
        render(Array.isArray(data.items) ? data.items : [])
      })
      .catch(function () {
        var app = document.getElementById('moments-app')
        if (app) app.innerHTML = '<div class="moments-error">瞬间没读出来，稍后再试。</div>'
      })
  }

  window.__momentsInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
