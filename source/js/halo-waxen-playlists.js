/*
 * waxen的歌单 —— 挂在 Halo 网抑云（plugin-ncm / Folia）上的访客歌单页
 * 1) 在 Folia 顶部 tab 栏追加「waxen的歌单」，点击进入 /music#/waxen
 * 2) /music#/waxen 下隐藏 Folia 原应用，渲染仿个人曲库样式的只读页面
 * 数据全部走 Halo 的匿名公开接口，歌单一改，刷新即见。
 */
(function () {
  'use strict';

  var API = '/apis/api.ncm.halo.run/v1alpha1/public';
  var UID = '17299312155';
  var HOME = '/music';
  var WAXEN_RE = /^#\/waxen(?:\/(\d+))?$/;
  var BLOG = 'https://waxen233.top';

  if (!/^\/music(\/|$)/.test(location.pathname)) return;

  function isWaxen() { return location.pathname === HOME && WAXEN_RE.test(location.hash); }
  function currentId() { var m = location.hash.match(WAXEN_RE); return m && m[1] ? m[1] : ''; }

  /* ---------- 样式 ---------- */
  var CSS = [
    '.wx-page{position:fixed;inset:0;z-index:2147483000;overflow:auto;color:#1c1c1e;',
    'font-family:"Zen Maru Gothic","PingFang SC","Microsoft YaHei",system-ui,sans-serif;',
    'background:radial-gradient(60% 80% at 18% 8%,#f8e5da 0%,transparent 62%),radial-gradient(55% 75% at 85% 22%,#e9e3f2 0%,transparent 62%),radial-gradient(70% 85% at 50% 100%,#f3e8e2 0%,transparent 72%),#f1ebe8}',
    '.wx-bar{display:flex;align-items:center;gap:18px;padding:22px 40px 8px;max-width:1500px;margin:0 auto}',
    '.wx-brand{font-size:22px;font-weight:700;letter-spacing:.02em;color:#1c1c1e;text-decoration:none;white-space:nowrap}',
    '.wx-tabs{display:inline-flex;align-items:center;padding:4px;border-radius:999px;background:rgba(0,0,0,.05);backdrop-filter:blur(12px);margin:0 auto}',
    '.wx-tab{position:relative;display:inline-flex;align-items:center;justify-content:center;padding:6px 18px;border-radius:999px;font-size:13px;color:rgba(28,28,30,.62);text-decoration:none;white-space:nowrap}',
    '.wx-tab:hover{color:#1c1c1e}',
    '.wx-tab.on{background:#fff;color:#1c1c1e;box-shadow:0 2px 10px rgba(0,0,0,.08)}',
    '.wx-right{display:flex;align-items:center;gap:10px;margin-left:auto}',
    '.wx-ghost{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:999px;font-size:13px;color:rgba(28,28,30,.72);text-decoration:none;background:rgba(255,255,255,.55);backdrop-filter:blur(10px)}',
    '.wx-ghost:hover{background:rgba(255,255,255,.9);color:#1c1c1e}',
    '.wx-main{max-width:1180px;margin:0 auto;padding:34px 40px 80px}',
    '.wx-title{font-size:38px;font-weight:800;letter-spacing:.01em;margin:8px 0 10px;line-height:1.2}',
    '.wx-sub{display:flex;align-items:center;gap:8px;font-size:13px;color:rgba(28,28,30,.55);margin-bottom:26px}',
    '.wx-dot{width:7px;height:7px;border-radius:50%;background:#e8b04b;display:inline-block}',
    '.wx-card{background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.75);border-radius:26px;padding:10px 26px;backdrop-filter:blur(18px);box-shadow:0 10px 40px rgba(80,60,50,.06)}',
    '.wx-row{display:flex;align-items:center;gap:16px;padding:16px 4px;text-decoration:none;color:inherit;border-bottom:1px dotted rgba(28,28,30,.14)}',
    '.wx-row:last-child{border-bottom:0}',
    '.wx-row:hover{background:rgba(255,255,255,.45);border-radius:14px}',
    '.wx-idx{width:34px;font-size:12px;color:rgba(28,28,30,.45);font-variant-numeric:tabular-nums;flex:none;padding-left:6px}',
    '.wx-cover{width:52px;height:52px;border-radius:12px;object-fit:cover;flex:none;background:#e7e1dc;box-shadow:0 3px 10px rgba(0,0,0,.08)}',
    '.wx-cover.lg{width:74px;height:74px;border-radius:16px}',
    '.wx-meta{min-width:0;flex:1;display:block}',
    '.wx-name{display:block;font-size:15px;font-weight:700;line-height:1.35;color:#1c1c1e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.wx-artist{display:block;font-size:12.5px;color:rgba(28,28,30,.55);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.wx-time{font-size:12.5px;color:rgba(28,28,30,.5);font-variant-numeric:tabular-nums;flex:none;padding-right:8px}',
    '.wx-chev{color:rgba(28,28,30,.35);flex:none;padding-right:8px}',
    '.wx-back{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:rgba(28,28,30,.6);text-decoration:none;margin-bottom:14px;background:none;border:0;cursor:pointer;padding:0}',
    '.wx-back:hover{color:#1c1c1e}',
    '.wx-pl-head{display:flex;align-items:center;gap:16px;margin-bottom:16px}',
    '.wx-pl-title{font-size:24px;font-weight:800;line-height:1.3}',
    '.wx-pl-sub{font-size:12.5px;color:rgba(28,28,30,.55);margin-top:4px}',
    '.wx-state{padding:44px 20px;text-align:center;color:rgba(28,28,30,.55);font-size:14px}',
    '.wx-retry{margin-top:12px;padding:8px 20px;border-radius:999px;border:0;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.08);cursor:pointer;font-size:13px;color:#1c1c1e}',
    '.wx-err{font-size:12px;color:rgba(180,60,60,.8);margin-top:8px}',
    '@media (max-width:720px){.wx-bar{flex-wrap:wrap;padding:16px 18px 4px;gap:10px}.wx-tabs{order:3;width:100%;margin:0;justify-content:space-between;overflow-x:auto}.wx-tab{padding:6px 10px;font-size:12px}.wx-main{padding:22px 18px 60px}.wx-title{font-size:28px}.wx-card{padding:6px 12px;border-radius:20px}.wx-cover{width:44px;height:44px}.wx-idx{width:24px}.wx-right{margin-left:auto}.wx-ghost{padding:6px 12px;font-size:12px}}'
  ].join('');

  function addStyle(css, id) {
    if (id && document.getElementById(id)) return;
    var s = document.createElement('style');
    if (id) s.id = id;
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 原生栏：注入第 5 个 tab ---------- */
  var TAB_CLASS = 'relative inline-flex items-center justify-center px-4 py-1.5 rounded-full text-xs font-medium transition-colors';

  function findTabButtons() {
    var labels = ['歌单', '推荐', '探索', '专辑'];
    var btns = [].slice.call(document.querySelectorAll('button')).filter(function (b) {
      return b.className && b.className.indexOf('rounded-full') !== -1;
    });
    var found = [];
    for (var i = 0; i < labels.length; i++) {
      var hit = null;
      for (var j = 0; j < btns.length; j++) {
        if (btns[j].textContent.trim() === labels[i]) { hit = btns[j]; break; }
      }
      if (!hit) return null;
      found.push(hit);
    }
    return found;
  }

  function injectNativeTab() {
    if (isWaxen()) return;
    if (document.querySelector('[data-wx-tab]')) return;
    var found = findTabButtons();
    if (!found) return;
    var holders = found.map(function (b) { return b.parentElement; });
    var container = holders[0] && holders[0].parentElement;
    if (!container) return;
    for (var i = 0; i < holders.length; i++) {
      if (holders[i].parentElement !== container) return;
    }
    var a = document.createElement('a');
    a.href = HOME + '#/waxen';
    a.textContent = 'waxen的歌单';
    a.setAttribute('data-wx-tab', '1');
    a.className = found[0].className;
    a.style.textDecoration = 'none';
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      openWaxen('');
    });
    var holder = document.createElement('span');
    holder.className = holders[0].className;
    holder.appendChild(a);
    container.insertBefore(holder, holders[holders.length - 1].nextSibling);
    applyNativeActive(container);
  }

  function applyNativeActive(container) {
    var a = container.querySelector('[data-wx-tab]');
    if (!a) return;
    var on = isWaxen();
    a.style.color = on ? '#1c1c1e' : '';
    a.style.background = on ? '#fff' : '';
    a.style.boxShadow = on ? '0 2px 10px rgba(0,0,0,.08)' : '';
  }

  /* ---------- 自己渲染 waxen 页 ---------- */
  var cached = { playlists: null };
  var renderSeq = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(ms) {
    var t = Math.max(0, Math.round((+ms || 0) / 1000));
    var m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function cover(url, size) {
    if (!url) return '';
    url = String(url).replace(/^http:\/\//, 'https://');
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 'param=' + size + 'y' + size;
  }

  function getJSON(path) {
    return fetch(API + path, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function loadPlaylists() {
    if (cached.playlists) return Promise.resolve(cached.playlists);
    return getJSON('/user_playlist?uid=' + UID + '&limit=60').then(function (res) {
      var list = (res && res.playlist) || [];
      cached.playlists = list.filter(function (p) {
        return p && p.id && !(p.creator && p.creator.userId && String(p.creator.userId) !== UID)
          && p.specialType !== 5 && p.subscribed !== true;
      }).map(function (p) {
        return { id: String(p.id), name: p.name || '未命名歌单', cover: p.coverImgUrl || '', count: p.trackCount || 0, creator: (p.creator && p.creator.nickname) || '' };
      });
      return cached.playlists;
    });
  }

  function loadTracks(id) {
    return getJSON('/playlist_detail?id=' + encodeURIComponent(id)).then(function (detail) {
      var meta = (detail && detail.playlist) || {};
      return getJSON('/playlist_track_all?id=' + encodeURIComponent(id) + '&limit=500&offset=0').then(function (res) {
        var songs = (res && res.songs) || [];
        return {
          meta: { id: String(meta.id || id), name: meta.name || '歌单', cover: meta.coverImgUrl || '', count: meta.trackCount != null ? meta.trackCount : songs.length },
          songs: songs.map(function (s) {
            return {
              id: s.id,
              name: s.name || '',
              artist: (s.ar || []).map(function (a) { return a.name; }).join(' / '),
              album: (s.al && s.al.name) || '',
              pic: (s.al && s.al.picUrl) || '',
              dt: s.dt
            };
          })
        };
      });
    });
  }

  function barHtml(activeTab) {
    function tab(label, href, key) {
      return '<a class="wx-tab' + (activeTab === key ? ' on' : '') + '" href="' + href + '" data-wx-go="' + href + '">' + label + '</a>';
    }
    return '<div class="wx-bar">'
      + '<a class="wx-brand" href="' + HOME + '" data-wx-go="' + HOME + '">网抑云</a>'
      + '<nav class="wx-tabs">'
      + tab('歌单', HOME, 'home')
      + tab('推荐', HOME, 'home')
      + tab('探索', HOME, 'home')
      + tab('专辑', HOME, 'home')
      + '<a class="wx-tab' + (activeTab === 'waxen' ? ' on' : '') + '" href="' + HOME + '#/waxen" data-wx-go="' + HOME + '#/waxen">waxen的歌单</a>'
      + '</nav>'
      + '<div class="wx-right">'
      + '<a class="wx-ghost" href="' + BLOG + '" title="回到博客">主页</a>'
      + '<a class="wx-ghost" href="' + BLOG + '">返回博客</a>'
      + '</div>'
      + '</div>';
  }

  function mountPage() {
    addStyle(CSS, 'wx-style');
    var app = document.getElementById('root');
    if (app) app.style.display = 'none';

    var old = document.getElementById('wx-page');
    if (old) old.remove();

    var page = document.createElement('div');
    page.id = 'wx-page';
    page.className = 'wx-page';
    page.innerHTML = barHtml('waxen')
      + '<main class="wx-main"><div class="wx-title">waxen的歌单</div>'
      + '<div class="wx-sub"><span class="wx-dot"></span>曲库改动会同步到网易云，这里看到的永远是最新</div>'
      + '<div class="wx-card" id="wx-body"><div class="wx-state">正在读取歌单…</div></div></main>';
    document.body.appendChild(page);
    document.body.style.overflow = 'hidden';

    page.addEventListener('click', function (ev) {
      var wxgo = ev.target.closest && ev.target.closest('[data-wx-open]');
      if (wxgo) {
        ev.preventDefault();
        openWaxen('');
        return;
      }
      var go = ev.target.closest && ev.target.closest('[data-wx-go]');
      if (go) {
        ev.preventDefault();
        var href = go.getAttribute('data-wx-go');
        if (location.pathname + location.hash !== href) {
          history.pushState({}, '', href);
          dispatchEvent(new PopStateEvent('popstate'));
        }
        return;
      }
      var back = ev.target.closest && ev.target.closest('[data-wx-back]');
      if (back) {
        openWaxen('');
        return;
      }
      var pl = ev.target.closest && ev.target.closest('[data-wx-pl]');
      if (pl) {
        ev.preventDefault();
        openWaxen(pl.getAttribute('data-wx-pl'));
        return;
      }
      var retry = ev.target.closest && ev.target.closest('[data-wx-retry]');
      if (retry) renderView(true);
    });

    renderView(false);
  }

  function openWaxen(id) {
    var target = '#/waxen' + (id ? '/' + id : '');
    if (location.hash === target) return;
    location.hash = target;
  }

  function goTo(path) {
    if (location.pathname + location.hash === path) return;
    history.pushState({}, '', path);
    dispatchEvent(new PopStateEvent('popstate'));
  }

  function stateHtml(msg, extra) {
    return '<div class="wx-state">' + esc(msg) + (extra || '') + '</div>';
  }

  function renderView(force) {
    var body = document.getElementById('wx-body');
    if (!body) return;
    var seq = ++renderSeq;
    var id = currentId();
    if (force) cached.playlists = null;

    if (!id) {
      body.innerHTML = stateHtml('正在读取歌单…');
      loadPlaylists().then(function (list) {
        if (seq !== renderSeq) return;
        if (!list.length) { body.innerHTML = stateHtml('这个账号下还没有公开歌单。'); return; }
        body.innerHTML = list.map(function (p) {
          return '<a class="wx-row" href="' + HOME + '#/waxen/' + esc(p.id) + '" data-wx-pl="' + esc(p.id) + '">'
            + '<img class="wx-cover lg" src="' + esc(cover(p.cover, 200)) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'
            + '<span class="wx-meta"><span class="wx-name">' + esc(p.name) + '</span>'
            + '<span class="wx-artist">' + esc(p.count) + ' 首 · ' + esc(p.creator) + '</span></span>'
            + '<svg class="wx-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 6 6 6-6 6"/></svg>'
            + '</a>';
        }).join('');
      }).catch(function (err) {
        if (seq !== renderSeq) return;
        body.innerHTML = stateHtml('读取歌单失败，可能是网络或接口暂时没响应。', '<div class="wx-err">' + esc(err.message) + '</div><button class="wx-retry" data-wx-retry>重试</button>');
      });
      return;
    }

    body.innerHTML = '<button class="wx-back" data-wx-back>← 返回歌单</button>' + stateHtml('正在读取曲目…');
    loadTracks(id).then(function (data) {
      if (seq !== renderSeq) return;
      var m = data.meta;
      var rows = data.songs.map(function (s, i) {
        return '<div class="wx-row">'
          + '<span class="wx-idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>'
          + '<img class="wx-cover" src="' + esc(cover(s.pic, 100)) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'
          + '<span class="wx-meta"><span class="wx-name">' + esc(s.name) + '</span>'
          + '<span class="wx-artist">' + esc(s.artist) + (s.album ? ' · ' + esc(s.album) : '') + '</span></span>'
          + '<span class="wx-time">' + esc(fmt(s.dt)) + '</span>'
          + '</div>';
      }).join('');
      body.innerHTML = '<button class="wx-back" data-wx-back>← 返回歌单</button>'
        + '<div class="wx-pl-head"><img class="wx-cover lg" src="' + esc(cover(m.cover, 220)) + '" alt="" onerror="this.style.visibility=\'hidden\'">'
        + '<div><div class="wx-pl-title">' + esc(m.name) + '</div>'
        + '<div class="wx-pl-sub">' + esc(m.count) + ' 首 · 游客可浏览 · 播放在网易云 App 里听</div></div></div>'
        + '<div>' + rows + '</div>';
    }).catch(function (err) {
      if (seq !== renderSeq) return;
      body.innerHTML = '<button class="wx-back" data-wx-back>← 返回歌单</button>' + stateHtml('读取曲目失败。', '<div class="wx-err">' + esc(err.message) + '</div><button class="wx-retry" data-wx-retry>重试</button>');
    });
  }

  /* ---------- 路由与循环 ---------- */
  function onRoute() {
    if (isWaxen()) {
      if (!document.getElementById('wx-page')) mountPage();
      else renderView(false);
    } else {
      var page = document.getElementById('wx-page');
      if (page) page.remove();
      var app = document.getElementById('root');
      if (app) app.style.display = '';
      document.body.style.overflow = '';
    }
  }

  window.addEventListener('popstate', onRoute);
  window.addEventListener('hashchange', onRoute);
  // Folia 自己也会 pushState，包一层
  var _push = history.pushState;
  history.pushState = function () {
    var r = _push.apply(this, arguments);
    setTimeout(onRoute, 0);
    return r;
  };

  function tick() {
    if (!isWaxen()) injectNativeTab();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { onRoute(); tick(); startObserver(); });
  } else {
    onRoute(); tick(); startObserver();
  }

  function startObserver() {
    var pending = false;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; tick(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 1200);
  }
})();
