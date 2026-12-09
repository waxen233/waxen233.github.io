(function () {
  'use strict'

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function initial(name) {
    var text = String(name || '').trim()
    return text ? text.charAt(0).toUpperCase() : '·'
  }

  function card(link) {
    var name = esc(link.name || '未命名站点')
    var url = esc(link.url || '#')
    var description = link.description ? '<div class="link-description">' + esc(link.description) + '</div>' : ''
    var avatarStyle = 'grid-column:1;justify-self:start;width:40px;height:40px;border-radius:50%;object-fit:cover'
    var avatar = link.logo
      ? '<img class="link-avatar" style="' + avatarStyle + '" src="' + esc(link.logo) + '" alt="" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline-flex\'"><span class="link-avatar-fallback" style="display:none">' + esc(initial(link.name)) + '</span>'
      : '<span class="link-avatar-fallback" style="' + avatarStyle + '">' + esc(initial(link.name)) + '</span>'

    return (
      '<a class="link-card" href="' + url + '" target="_blank" rel="noopener noreferrer" title="' + name + '" style="display:grid;grid-template-columns:40px minmax(0,1fr);column-gap:12px;align-items:center;justify-items:start;padding:14px 16px;text-align:left">' +
        avatar +
        '<div class="link-copy" style="grid-column:2;min-width:0;text-align:left">' +
          '<div class="link-name">' + name + '</div>' +
          description +
        '</div>' +
      '</a>'
    )
  }

  function render(app, data) {
    var groups = (data && Array.isArray(data.groups) ? data.groups : [])
      .filter(function (group) { return group && Array.isArray(group.links) && group.links.length })
    if (!groups.length) {
      app.innerHTML = '<div class="links-empty">友链还在慢慢攒。等有想交换的站点，会在这里补上。</div>'
      app.dataset.loaded = '1'
      return
    }

    app.innerHTML = groups.map(function (group) {
      return (
        '<section class="links-group">' +
          '<h2 class="links-group-title">' + esc(group.displayName || '友链') + '</h2>' +
          '<div class="links-grid">' + group.links.map(card).join('') + '</div>' +
        '</section>'
      )
    }).join('')
    app.dataset.loaded = '1'
  }

  function init() {
    var app = document.getElementById('links-app')
    if (!app || app.dataset.loaded === '1' || app.dataset.loading === '1') return
    app.dataset.loading = '1'

    fetch('/links/data.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status)
        return response.json()
      })
      .then(function (data) {
        render(app, data)
      })
      .catch(function () {
        app.innerHTML = '<div class="links-error">友链读取失败，请稍后再来。</div>'
        app.dataset.loaded = '1'
      })
      .finally(function () {
        app.dataset.loading = '0'
      })
  }

  window.__linksInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})();
