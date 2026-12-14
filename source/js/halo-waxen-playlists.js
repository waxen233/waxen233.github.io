/*
 * waxen的歌单 —— 挂在 Halo 网抑云（plugin-ncm / Folia）上的访客歌单页
 * 1) 在 Folia 顶部 tab 栏追加「waxen的歌单」，页面内点击切换
 * 2) 打开时隐藏 Folia 原应用，渲染仿个人曲库样式的只读页面（不改地址栏，免得和 Folia 的路由打架）
 * 数据全部走 Halo 的匿名公开接口，歌单一改，刷新即见。
 */
(function () {
  'use strict';

  var API = '/apis/api.ncm.halo.run/v1alpha1/public';
  var UID = '17299312155';
  var HOME = '/music';
  var BLOG = 'https://waxen233.top';
  var stateId = '';
  var wxOpen = false;

  if (!/^\/music(\/|$)/.test(location.pathname)) return;

  function isWaxen() { return wxOpen; }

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
    '.wx-row.track{align-items:center}',
    '.wx-row.playable{cursor:pointer}',
    '.wx-playicon{flex:none;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.7);color:#1c1c1e;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.06)}',
    '.wx-playicon:hover{background:#fff}',
    '.wx-playicon.vip{background:rgba(0,0,0,.05);color:rgba(28,28,30,.35);box-shadow:none}',
    '.wx-vip{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:6px;font-size:10.5px;font-weight:700;letter-spacing:.02em;color:#b0742a;background:rgba(232,176,75,.18);vertical-align:2px}',
    '.wx-row.playing .wx-name{color:#d2707e}',
    '.wx-player{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483001;display:none;align-items:center;gap:12px;width:min(720px,calc(100vw - 36px));padding:10px 16px;border-radius:22px;background:rgba(255,255,255,.82);backdrop-filter:blur(20px);box-shadow:0 12px 40px rgba(60,40,30,.18);border:1px solid rgba(255,255,255,.9)}',
    '.wx-player.on{display:flex}',
    '.wx-player img{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:none;background:#e7e1dc}',
    '.wx-player .wx-pmeta{min-width:110px;flex:1;line-height:1.3}',
    '.wx-player .wx-pname{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.wx-player .wx-partist{font-size:11.5px;color:rgba(28,28,30,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.wx-pplay{flex:none;width:36px;height:36px;border-radius:50%;border:0;background:#1c1c1e;color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
    '.wx-progress{flex:none;width:150px;accent-color:#d2707e;cursor:pointer}',
    '.wx-ptime{flex:none;font-size:11.5px;color:rgba(28,28,30,.55);font-variant-numeric:tabular-nums}',
    '.wx-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483002;max-width:calc(100vw - 40px);padding:10px 18px;border-radius:14px;background:rgba(28,28,30,.86);color:#fff;font-size:13px;line-height:1.5;box-shadow:0 10px 30px rgba(0,0,0,.2);opacity:0;transition:opacity .18s;pointer-events:none}',
    '.wx-toast.on{opacity:1}',
    '@media (max-width:720px){.wx-bar{flex-wrap:wrap;padding:16px 18px 4px;gap:10px}.wx-tabs{order:3;width:100%;margin:0;justify-content:space-between;overflow-x:auto}.wx-tab{padding:6px 10px;font-size:12px}.wx-main{padding:22px 18px 120px}.wx-title{font-size:28px}.wx-card{padding:6px 12px;border-radius:20px}.wx-cover{width:44px;height:44px}.wx-idx{width:24px}.wx-right{margin-left:auto}.wx-ghost{padding:6px 12px;font-size:12px}.wx-progress{width:70px}.wx-ptime{display:none}}'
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
    a.href = 'javascript:void(0)';
    a.setAttribute('role', 'button');
    a.textContent = 'waxen的歌单';
    a.setAttribute('data-wx-tab', '1');
    a.className = found[0].className;
    a.style.textDecoration = 'none';
    a.style.cursor = 'pointer';
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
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
              dt: s.dt,
              fee: typeof s.fee === 'number' ? s.fee : 0,
              vip: s.fee === 1 || s.fee === 4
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
      + '<a class="wx-tab' + (activeTab === 'waxen' ? ' on' : '') + '" href="javascript:void(0)" data-wx-tabpage="1">waxen的歌单</a>'
      + '</nav>'
      + '<div class="wx-right">'
      + '<a class="wx-ghost" href="javascript:void(0)" data-wx-login title="登录 Halo 后用自己的网易云账号听 VIP 曲目">登录 Halo</a>'
      + '<a class="wx-ghost" href="' + BLOG + '" title="回到博客">主页</a>'
      + '<a class="wx-ghost" href="' + BLOG + '">返回博客</a>'
      + '</div>'
      + '</div>';
  }

  function mountPage(remount) {
    if (remount) console.log('[wx] remounting overlay');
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
    // 播放器和提示放到 body 上，避免跟着覆盖层滚动或受其层叠影响
    var plWrap = document.createElement('div');
    plWrap.innerHTML = playerHtml();
    var pl = plWrap.firstElementChild;
    document.body.appendChild(pl);
    var ts = document.createElement('div');
    ts.id = 'wx-toast';
    ts.className = 'wx-toast';
    document.body.appendChild(ts);
    document.body.style.overflow = 'hidden';

    page.addEventListener('click', function (ev) {
      var wxgo = ev.target.closest && ev.target.closest('[data-wx-tabpage]');
      if (wxgo) {
        ev.preventDefault();
        return;
      }
      var go = ev.target.closest && ev.target.closest('[data-wx-go]');
      if (go) {
        ev.preventDefault();
        closeWaxen();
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
      var login = ev.target.closest && ev.target.closest('[data-wx-login]');
      if (login) {
        ev.preventDefault();
        closeWaxen();
        toast('已回到原生页面，点「登录 Halo」后用自己的网易云账号听 VIP 曲目');
        return;
      }
      var song = ev.target.closest && ev.target.closest('[data-wx-song]');
      if (song) {
        ev.preventDefault();
        var sid = song.getAttribute('data-wx-song');
        if (song.getAttribute('data-wx-vip') === '1') {
          toast('这是 VIP / 版权曲目，游客匿名听不了。登录 Halo 后用自己的网易云账号可以听。');
          return;
        }
        playSong(sid);
        return;
      }
      var pp = ev.target.closest && ev.target.closest('[data-wx-pp]');
      if (pp) {
        ev.preventDefault();
        togglePlay();
      }
    });

    renderView(false);
  }

  function openWaxen(id) {
    stateId = id || '';
    wxOpen = true;
    if (!document.getElementById('wx-page')) mountPage();
    else renderView(false);
  }

  function closeWaxen() {
    wxOpen = false;
    killAudio();
    var page = document.getElementById('wx-page');
    if (page) page.remove();
    var plEl = document.getElementById('wx-player');
    if (plEl) plEl.remove();
    var tsEl = document.getElementById('wx-toast');
    if (tsEl) tsEl.remove();
    var app = document.getElementById('root');
    if (app) app.style.display = '';
    document.body.style.overflow = '';
    stateId = '';
    setTimeout(tick, 0);
  }

  /* ---------- 播放器（匿名直链，只对免费曲目有效） ---------- */
  var audio = null;
  var curId = '';
  var curMeta = null;
  var toastTimer = 0;

  function toast(text) {
    var el = document.getElementById('wx-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 3600);
  }
  function playerHtml() {
    return '<div class="wx-player" id="wx-player">'
      + '<img id="wx-pcover" alt="">'
      + '<div class="wx-pmeta"><div class="wx-pname" id="wx-pname">未在播放</div><div class="wx-partist" id="wx-partist"></div></div>'
      + '<button class="wx-pplay" type="button" data-wx-pp aria-label="播放或暂停" id="wx-pp"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button>'
      + '<input class="wx-progress" type="range" min="0" max="1000" value="0" data-wx-seek aria-label="进度">'
      + '<span class="wx-ptime" id="wx-ptime">0:00 / 0:00</span>'
      + '</div>';
  }
  function songById(id) {
    return listsCache[String(id)] || null;
  }
  var listsCache = {};
  function findSong(id) {
    var map = {};
    for (var k in listsCache) map[k] = listsCache[k];
    return (trackCache[id] || null);
  }
  var trackCache = {};
  function rememberTrack(m) {
    if (m && m.id) trackCache[String(m.id)] = m;
  }
  function paintRowState() {
    var rows = document.querySelectorAll('#wx-body .wx-row.track');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var on = audio && curId === r.getAttribute('data-wx-song');
      r.classList.toggle('playing', !!on);
    }
  }
  function updatePlayer() {
    var p = document.getElementById('wx-player');
    if (!p) return;
    if (!audio || !curMeta) { p.classList.remove('on'); return; }
    p.classList.add('on');
    document.getElementById('wx-pname').textContent = curMeta.name || '';
    document.getElementById('wx-partist').textContent = curMeta.artist || '';
    var img = document.getElementById('wx-pcover');
    if (curMeta.pic) { img.src = cover(curMeta.pic, 80); img.style.visibility = 'visible'; } else { img.style.visibility = 'hidden'; }
    document.getElementById('wx-pp').innerHTML = audio.paused
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>';
    var d = audio.duration;
    var ct = audio.currentTime || 0;
    document.getElementById('wx-ptime').textContent = fmt(ct * 1000) + ' / ' + (isFinite(d) ? fmt(d * 1000) : '0:00');
    var rg = p.querySelector('[data-wx-seek]');
    if (rg && isFinite(d) && d > 0 && !rg._drag) rg.value = Math.round(ct / d * 1000);
  }
  function killAudio() {
    if (audio) {
      try { audio.pause(); } catch (e) {}
      audio.src = '';
      audio = null;
    }
    curId = '';
    curMeta = null;
  }
  function playSong(id) {
    var meta = trackCache[String(id)];
    if (!meta) return;
    if (audio && curId === String(id)) { togglePlay(); return; }
    killAudio();
    curId = String(id);
    curMeta = meta;
    audio = new Audio('https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(id) + '.mp3');
    audio.preload = 'auto';
    audio.addEventListener('play', updatePlayer);
    audio.addEventListener('pause', updatePlayer);
    audio.addEventListener('timeupdate', function () {
      var p = document.getElementById('wx-player');
      if (!p || !audio) return;
      var d = audio.duration, ct = audio.currentTime || 0;
      document.getElementById('wx-ptime').textContent = fmt(ct * 1000) + ' / ' + (isFinite(d) ? fmt(d * 1000) : '0:00');
      var rg = p.querySelector('[data-wx-seek]');
      if (rg && isFinite(d) && d > 0 && !rg._drag) rg.value = Math.round(ct / d * 1000);
    });
    audio.addEventListener('ended', function () { updatePlayer(); });
    audio.addEventListener('error', function () {
      toast('这首歌游客听不了（VIP 或版权限制），登录网易云后可以听。');
      killAudio();
      updatePlayer();
      paintRowState();
    });
    var pr = audio.play();
    if (pr && pr.catch) {
      pr.catch(function () {
        // 自动播放被拦截：保留播放器，让用户点播放键
        toast('点一下播放按钮开始播放。');
      });
    }
    updatePlayer();
    paintRowState();
  }
  function togglePlay() {
    if (!audio) return;
    if (audio.paused) { audio.play(); } else { audio.pause(); }
    updatePlayer();
  }

  function stateHtml(msg, extra) {
    return '<div class="wx-state">' + esc(msg) + (extra || '') + '</div>';
  }

  function renderView(force) {
    var body = document.getElementById('wx-body');
    if (!body) return;
    var seq = ++renderSeq;
    var id = stateId;
    if (force) cached.playlists = null;

    if (!id) {
      body.innerHTML = stateHtml('正在读取歌单…');
      loadPlaylists().then(function (list) {
        if (seq !== renderSeq) return;
        if (!list.length) { body.innerHTML = stateHtml('这个账号下还没有公开歌单。'); return; }
        body.innerHTML = list.map(function (p) {
          return '<a class="wx-row" href="javascript:void(0)" data-wx-pl="' + esc(p.id) + '">'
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
      data.songs.forEach(rememberTrack);
      var rows = data.songs.map(function (s, i) {
        var playing = audio && curId === String(s.id);
        return '<div class="wx-row track' + (s.vip ? ' viprow' : ' playable') + (playing ? ' playing' : '') + '" data-wx-song="' + esc(s.id) + '" data-wx-vip="' + (s.vip ? '1' : '0') + '">'
          + '<span class="wx-idx">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>'
          + '<img class="wx-cover" src="' + esc(cover(s.pic, 100)) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'
          + '<span class="wx-meta"><span class="wx-name">' + esc(s.name) + (s.vip ? '<span class="wx-vip">VIP</span>' : '') + '</span>'
          + '<span class="wx-artist">' + esc(s.artist) + (s.album ? ' · ' + esc(s.album) : '') + '</span></span>'
          + '<button class="wx-playicon' + (s.vip ? ' vip' : '') + '" type="button" aria-label="' + (s.vip ? 'VIP 曲目' : '播放') + '" title="' + (s.vip ? 'VIP / 版权曲目，登录后听' : '播放') + '">'
          + (s.vip
            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>')
          + '</button>'
          + '<span class="wx-time">' + esc(fmt(s.dt)) + '</span>'
          + '</div>';
      }).join('');
      body.innerHTML = '<button class="wx-back" data-wx-back>← 返回歌单</button>'
        + '<div class="wx-pl-head"><img class="wx-cover lg" src="' + esc(cover(m.cover, 220)) + '" alt="" onerror="this.style.visibility=\'hidden\'">'
        + '<div><div class="wx-pl-title">' + esc(m.name) + '</div>'
        + '<div class="wx-pl-sub">' + esc(m.count) + ' 首 · 带播放键的免费曲目游客可直接听 · VIP 曲目需登录网易云</div></div></div>'
        + '<div>' + rows + '</div>';
    }).catch(function (err) {
      if (seq !== renderSeq) return;
      body.innerHTML = '<button class="wx-back" data-wx-back>← 返回歌单</button>' + stateHtml('读取曲目失败。', '<div class="wx-err">' + esc(err.message) + '</div><button class="wx-retry" data-wx-retry>重试</button>');
    });
  }

  document.addEventListener('input', function (ev) {
    var rg = ev.target;
    if (rg && rg.matches && rg.matches('[data-wx-seek]') && audio && isFinite(audio.duration)) {
      rg._drag = true;
      audio.currentTime = audio.duration * (rg.value / 1000);
    }
  });
  document.addEventListener('change', function (ev) {
    var rg = ev.target;
    if (rg && rg.matches && rg.matches('[data-wx-seek]')) rg._drag = false;
  });

  /* ---------- 循环 ---------- */
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && isWaxen()) closeWaxen();
  });

  function tick() {
    if (wxOpen) {
      if (!document.getElementById('wx-page')) mountPage(true);
    } else {
      injectNativeTab();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { tick(); startObserver(); });
  } else {
    tick(); startObserver();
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
