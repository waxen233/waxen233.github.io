/* 侧栏统计：用站点自己的 GoatCounter 总量，不再依赖不蒜子。 */
(function () {
  'use strict';

  var SOURCE = '/data/goat-stats.json';

  function makeItem(id, label, value) {
    var item = document.createElement('div');
    item.className = 'webinfo-item goat-stat-item';
    item.innerHTML = '<div class="item-name">' + label + ' :</div>' +
      '<div class="item-count" id="' + id + '">' + value + '</div>';
    return item;
  }

  function init() {
    var box = document.querySelector('.card-webinfo .webinfo');
    if (!box) return;

    box.querySelectorAll('.goat-stat-item').forEach(function (el) { el.remove(); });

    var uv = makeItem('goat-site-uv', '本站访客数', '—');
    var pv = makeItem('goat-site-pv', '本站总浏览量', '—');
    var anchor = box.querySelector('#last-push-date')?.closest('.webinfo-item');
    if (anchor) {
      box.insertBefore(uv, anchor);
      box.insertBefore(pv, anchor);
    } else {
      box.appendChild(uv);
      box.appendChild(pv);
    }

    fetch(SOURCE + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (data) {
        var fmt = function (n) { return Number(n || 0).toLocaleString('zh-CN'); };
        var uvEl = document.getElementById('goat-site-uv');
        var pvEl = document.getElementById('goat-site-pv');
        if (uvEl) uvEl.textContent = fmt(data.siteUV);
        if (pvEl) pvEl.textContent = fmt(data.sitePV);
      })
      .catch(function () {
        var uvEl = document.getElementById('goat-site-uv');
        var pvEl = document.getElementById('goat-site-pv');
        if (uvEl) uvEl.textContent = '—';
        if (pvEl) pvEl.textContent = '—';
      });
  }

  window.__goatStatsInit = init;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
