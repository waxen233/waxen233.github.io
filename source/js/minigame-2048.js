/* 2048 千早爱音同人小游戏
 * 玩法逻辑参考 Gabriele Cirulli 的 2048（MIT），界面与解锁逻辑为本站自写。
 */
(function () {
  'use strict';

  var SIZE = 4;
  var KEY_BEST = 'waxen-2048-best';
  var KEY_UNLOCKED = 'waxen-2048-unlocked';
  var KEY_STICKERS = 'waxen-2048-stickers';
  var KEY_NAME = 'waxen-2048-name';
  var RANK_API = 'https://halo.waxen233.top/rank-api'; // 排行榜地址，留空则整个上榜入口不出现
  var RANK_MIN = 128;
  var FETCH_TIMEOUT = 8000;

  var UNLOCKS = [
    {
      value: 128,
      img: '/img/play/unlock/128.jpg',
      kicker: '128 第一张回忆',
      title: '先别急着否定自己。',
      text: '她不是最厉害的那个，但她每次都还是站回去了。',
    },
    {
      value: 512,
      img: '/img/play/unlock/512.jpg',
      kicker: '512 第二张回忆',
      title: '会搞砸，会放弃，也会把话说得很满。',
      text: '但她从不真的走开。',
    },
    {
      value: 2048,
      img: '/img/play/unlock/2048.jpg',
      kicker: '2048 最后的入口',
      title: '即使迷茫，也要继续前进。',
      text: '数字叠到这里，MyGO!!!!! 彩蛋站的门就开了。',
      link: '/mygo/',
    },
  ];

  var STICKERS = [
    { value: 32, src: '/img/play/stickers/lost.png', alt: '迷茫' },
    { value: 64, src: '/img/play/stickers/appear.png', alt: '突然出现' },
    { value: 128, src: '/img/play/stickers/matcha.png', alt: '喜欢抹茶' },
    { value: 256, src: '/img/play/stickers/interesting.png', alt: '有趣的女人' },
  ];

  var activeCleanup = null;

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* ignore */ }
  }

  function fetchWithTimeout(url, options) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var id = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, FETCH_TIMEOUT);
    var opts = Object.assign({ signal: ctrl ? ctrl.signal : undefined }, options || {});
    return fetch(url, opts).finally(function () { window.clearTimeout(id); });
  }

  function init() {
    var root = document.getElementById('play-2048');
    if (!root) return;

    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }

    var boardEl = document.getElementById('p-board');
    var scoreEl = document.getElementById('p-score');
    var bestEl = document.getElementById('p-best');
    var overlay = document.getElementById('p-overlay');
    var overlayTitle = document.getElementById('p-overlay-title');
    var overlayText = document.getElementById('p-overlay-text');
    var againBtn = document.getElementById('p-again');
    var newBtn = document.getElementById('p-new');
    var pauseBtn = document.getElementById('p-pause');
    var cardsEl = document.getElementById('p-cards');
    var collectionEl = root.querySelector('.p-collection');
    var modal = document.getElementById('p-modal');
    var modalImg = document.getElementById('p-modal-img');
    var modalKicker = document.getElementById('p-modal-kicker');
    var modalTitle = document.getElementById('p-modal-title');
    var modalText = document.getElementById('p-modal-text');
    var modalLink = document.getElementById('p-modal-link');
    var modalClose = document.getElementById('p-modal-close');
    var toast = document.getElementById('p-toast');
    var toastImg = document.getElementById('p-toast-img');
    var toastKicker = document.getElementById('p-toast-kicker');
    var toastText = document.getElementById('p-toast-text');
    var toastLink = document.getElementById('p-toast-link');
    var rankEl = document.getElementById('p-rank');
    var rankList = document.getElementById('p-rank-list');
    var rankEmpty = document.getElementById('p-rank-empty');
    var rankPager = document.getElementById('p-rank-pager');
    var rankSubmit = document.getElementById('p-rank-submit');
    var rankName = document.getElementById('p-rank-name');
    var rankSend = document.getElementById('p-rank-send');
    var rankNote = document.getElementById('p-rank-note-msg');
    var rankSubmitted = false;
    var rankPageEl = document.getElementById('p-rank-page');
    var rankPrev = document.getElementById('p-rank-prev');
    var rankNext = document.getElementById('p-rank-next');
    var submitBox = document.getElementById('p-submit');
    var nameInput = document.getElementById('p-name');
    var sendBtn = document.getElementById('p-send');
    var submitNote = document.getElementById('p-submit-note');

    if (!boardEl || !modal || !toast) return;

    var unlocked = readJSON(KEY_UNLOCKED, []);
    var earnedStickers = readJSON(KEY_STICKERS, []);
    var best = Number(readJSON(KEY_BEST, 0)) || 0;

    var grid = [];
    var tiles = [];
    var nextId = 1;
    var score = 0;
    var over = false;
    var paused = false;
    var manualPaused = false;
    var timers = new Set();
    var pointerStart = null;
    var toastQueue = [];
    var toastBusy = false;
    var toastHideId = null;
    var encourageTimer = null;
    var encourageIndex = 0;
    var moveCount = 0;
    var boundCleanups = [];

    function on(target, event, handler) {
      if (!target) return;
      target.addEventListener(event, handler);
      boundCleanups.push(function () { target.removeEventListener(event, handler); });
    }

    var ENCOURAGE = [
      '别急，先把眼前这一格看好。',
      '这一步有点犹豫呢，要相信自己。',
      '没关系，迷路也算在前进。',
      '我在旁边看着哦，继续。',
      '再撑一下，就快合上了。',
      '累了就眨眨眼，棋盘不会跑。',
      '你刚才那一下，挺帅的。',
      '不要停下来啊，前面还有光。',
    ];

    function wait(fn, ms) {
      var id = window.setTimeout(function () {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function clearTimers() {
      timers.forEach(function (id) { window.clearTimeout(id); });
      timers.clear();
    }

    function enqueueToast(item) {
      toastQueue.push(item);
      pumpToast();
    }

    function pumpToast() {
      if (toastBusy || !toastQueue.length) return;
      toastBusy = true;
      var item = toastQueue.shift();
      if (item.img) {
        toastImg.src = item.img;
        toastImg.alt = item.alt || '';
        toastImg.hidden = false;
      } else {
        toastImg.hidden = true;
        toastImg.removeAttribute('src');
      }
      toastKicker.textContent = item.kicker || '';
      toastText.textContent = item.text || '';
      if (item.link) {
        toastLink.href = item.link;
        toastLink.hidden = false;
      } else {
        toastLink.hidden = true;
      }
      toast.hidden = false;
      if (toastHideId) window.clearTimeout(toastHideId);
      toastHideId = wait(function () { hideToast(); }, item.link ? 7000 : 4600);
    }

    function hideToast() {
      if (toastHideId) {
        window.clearTimeout(toastHideId);
        toastHideId = null;
      }
      toast.hidden = true;
      toastBusy = false;
      if (toastQueue.length) wait(pumpToast, 300);
    }

    function startEncouragement() {
      if (encourageTimer) window.clearTimeout(encourageTimer);
      var gaps = [14, 26, 38, 20];
      var delay = gaps[Math.floor(Math.random() * gaps.length)] * 1000;
      encourageTimer = window.setTimeout(function () {
        if (!over && !paused && !manualPaused && moveCount >= 2 && !toastBusy) {
          var line = ENCOURAGE[encourageIndex % ENCOURAGE.length];
          encourageIndex += 1;
          enqueueToast({ kicker: 'ANON 陪着你', text: line });
        }
        if (!over) startEncouragement();
      }, delay);
    }

    function emptyGrid() {
      var g = [];
      for (var r = 0; r < SIZE; r++) {
        g.push([null, null, null, null]);
      }
      return g;
    }

    function tileClass(value) {
      var v = Math.min(value, 4096);
      return 'p-tile v' + v;
    }

    function paintTile(tile) {
      tile.el.className = tileClass(tile.value);
      tile.el.dataset.digits = String(tile.value).length;
      tile.el.textContent = String(tile.value);
      tile.el.style.setProperty('--r', tile.row);
      tile.el.style.setProperty('--c', tile.col);
    }

    function createTile(value, row, col, fresh) {
      var el = document.createElement('div');
      el.className = 'p-tile';
      el.style.setProperty('--r', row);
      el.style.setProperty('--c', col);
      el.setAttribute('aria-hidden', 'true');
      boardEl.appendChild(el);
      var tile = { id: nextId++, value: value, row: row, col: col, el: el, merged: false };
      paintTile(tile);
      if (fresh) {
        el.classList.add('is-new');
        wait(function () { el.classList.remove('is-new'); }, 220);
      }
      tiles.push(tile);
      return tile;
    }

    function randomEmpty() {
      var cells = [];
      for (var r = 0; r < SIZE; r++) {
        for (var c = 0; c < SIZE; c++) {
          if (!grid[r][c]) cells.push([r, c]);
        }
      }
      if (!cells.length) return null;
      return cells[Math.floor(Math.random() * cells.length)];
    }

    function addRandomTile() {
      var cell = randomEmpty();
      if (!cell) return null;
      var tile = createTile(Math.random() < 0.9 ? 2 : 4, cell[0], cell[1], true);
      grid[cell[0]][cell[1]] = tile;
      return tile;
    }

    function scorePaint() {
      scoreEl.textContent = score.toLocaleString('zh-CN');
      if (score > best) {
        best = score;
        try { localStorage.setItem(KEY_BEST, String(best)); } catch (err) { /* ignore */ }
      }
      bestEl.textContent = best.toLocaleString('zh-CN');
      syncRankSubmit();
    }

    /* 分数够了就在榜下面直接给出上榜入口，不必等到这一局结束 */
    function syncRankSubmit() {
      if (!rankSubmit) return;
      var can = !!RANK_API && score >= RANK_MIN && !rankSubmitted;
      rankSubmit.hidden = !can;
      if (can && rankName && !rankName.value) {
        rankName.value = readJSON(KEY_NAME, '') || '';
      }
    }

    function maxValue() {
      return tiles.reduce(function (max, tile) { return Math.max(max, tile.value); }, 0);
    }

    function saveUnlock(value) {
      if (unlocked.indexOf(value) === -1) unlocked.push(value);
      writeJSON(KEY_UNLOCKED, unlocked);
      paintCards();
    }

    function paintCards() {
      cardsEl.innerHTML = '';
      var owned = UNLOCKS.filter(function (item) { return unlocked.indexOf(item.value) !== -1; });
      if (collectionEl) collectionEl.hidden = owned.length === 0;
      owned.forEach(function (item) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'p-card';
        card.setAttribute('aria-label', String(item.value));
        var img = document.createElement('img');
        img.src = item.img;
        img.alt = '';
        img.loading = 'lazy';
        var label = document.createElement('span');
        label.className = 'p-card-label';
        label.textContent = String(item.value);
        card.appendChild(img);
        card.appendChild(label);
        card.addEventListener('click', function () { showUnlockModal(item); });
        cardsEl.appendChild(card);
      });
    }

    function showUnlockModal(item) {
      modalImg.src = item.img;
      modalImg.alt = item.title;
      modalKicker.textContent = item.kicker;
      modalTitle.textContent = item.title;
      modalText.textContent = item.text;
      if (item.link) {
        modalLink.href = item.link;
        modalLink.hidden = false;
      } else {
        modalLink.hidden = true;
      }
      modal.hidden = false;
      paused = true;
      window.setTimeout(function () { modalClose.focus(); }, 40);
    }

    function closeModal() {
      modal.hidden = true;
      paused = false;
    }

    function checkUnlocks() {
      var max = maxValue();
      var pending = UNLOCKS.filter(function (item) {
        return max >= item.value && unlocked.indexOf(item.value) === -1;
      });
      pending.forEach(function (item) {
        saveUnlock(item.value);
        enqueueToast({
          img: item.img,
          kicker: item.kicker,
          text: item.title + ' ' + item.text,
          link: item.link,
        });
      });
      queueStickers(max);
    }

    function queueStickers(max) {
      STICKERS.forEach(function (item) {
        if (max >= item.value && earnedStickers.indexOf(item.value) === -1) {
          earnedStickers.push(item.value);
          writeJSON(KEY_STICKERS, earnedStickers);
          enqueueToast({
            img: item.src,
            alt: item.alt,
            kicker: '小贴纸',
            text: '「' + item.alt + '」贴纸到手。',
          });
        }
      });
    }

    function canMove() {
      if (randomEmpty()) return true;
      for (var r = 0; r < SIZE; r++) {
        for (var c = 0; c < SIZE; c++) {
          var v = grid[r][c] ? grid[r][c].value : 0;
          if (r + 1 < SIZE && grid[r + 1][c] && grid[r + 1][c].value === v) return true;
          if (c + 1 < SIZE && grid[r][c + 1] && grid[r][c + 1].value === v) return true;
        }
      }
      return false;
    }

    function showOver() {
      over = true;
      overlayTitle.textContent = '这局到这里了。';
      overlayText.textContent = '得分 ' + score.toLocaleString('zh-CN') + '，再来一次？';
      overlay.hidden = false;
      readySubmit();
    }

    /* ---- 排行榜 ---- */

    var rankPage = 1;
    var rankSize = 10;
    var rankTotal = 0;
    var rankMine = '';

    function rankUrl(path) {
      return RANK_API ? RANK_API.replace(/\/$/, '') + path : '';
    }

    function paintRank(rows, mine, total, page) {
      if (!rankEl || !rankList) return;
      rankTotal = typeof total === 'number' ? total : (rows || []).length;
      rankSize = Math.max(1, rankSize || 10);
      var pages = Math.max(1, Math.ceil(rankTotal / rankSize));
      rankPage = Math.min(Math.max(1, page || rankPage), pages);
      rankMine = mine || '';

      rankList.textContent = '';
      var offset = (rankPage - 1) * rankSize;
      (rows || []).forEach(function (row, i) {
        var li = document.createElement('li');
        li.className = 'p-rank-row';
        if (mine && row.name && row.name.toLowerCase() === mine.toLowerCase()) {
          li.className += ' is-me';
        }
        var no = document.createElement('span');
        no.className = 'p-rank-no';
        no.textContent = String(offset + i + 1).padStart(2, '0');
        var name = document.createElement('span');
        name.className = 'p-rank-name';
        name.textContent = row.name;
        var sc = document.createElement('span');
        sc.className = 'p-rank-score';
        sc.textContent = Number(row.score).toLocaleString('zh-CN');
        li.appendChild(no);
        li.appendChild(name);
        li.appendChild(sc);
        rankList.appendChild(li);
      });

      if (rankEmpty) rankEmpty.hidden = !!(rows && rows.length);
      if (rankPager) {
        rankPager.hidden = pages <= 1;
        if (rankPageEl) rankPageEl.textContent = '第 ' + rankPage + ' / ' + pages + ' 页';
        if (rankPrev) rankPrev.disabled = rankPage <= 1;
        if (rankNext) rankNext.disabled = rankPage >= pages;
      }
      rankEl.hidden = false;
    }

    function loadRank(mine, page) {
      if (!RANK_API || !rankList) return;
      var target = Math.max(1, page || 1);
      fetchWithTimeout(rankUrl('/top?page=' + target + '&size=' + rankSize), { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (data && Array.isArray(data.board)) {
            paintRank(data.board, mine, data.total, data.page);
          }
        })
        .catch(function () { /* 榜拉不到就不显示，不影响玩 */ });
    }

    function readySubmit() {
      if (!RANK_API || !submitBox || !sendBtn) return;
      if (score < RANK_MIN || rankSubmitted) return;
      if (nameInput) nameInput.value = readJSON(KEY_NAME, '') || '';
      submitBox.hidden = false;
      if (submitNote) submitNote.hidden = true;
    }

    function submitScore(fromInline) {
      if (!RANK_API) return;
      var input = fromInline ? rankName : nameInput;
      var btn = fromInline ? rankSend : sendBtn;
      var note = fromInline ? rankNote : submitNote;
      if (!btn) return;
      var name = (input && input.value || '').trim().slice(0, 12);
      if (!name) {
        if (note) {
          note.textContent = '先写个名字。';
          note.hidden = false;
        }
        if (input) input.focus();
        return;
      }
      btn.disabled = true;
      if (note) {
        note.textContent = '正在提交…';
        note.hidden = false;
      }
      fetchWithTimeout(rankUrl('/score'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, score: score }),
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (res) {
          btn.disabled = false;
          if (!res.ok || !res.data || !res.data.ok) {
            var msg = res.data && res.data.error;
            if (note) {
              note.textContent = (msg === 'rate_limited' || msg === 'rate_limited_hour') ? '提交太快了，歇一会儿再试。'
                : msg === 'bad_name' ? '名字只能用文字和数字，12 个字以内。'
                : '没提交成功，过会儿再试。';
              note.hidden = false;
            }
            return;
          }
          writeJSON(KEY_NAME, name);
          rankSubmitted = true;
          if (submitBox) submitBox.hidden = true;
          if (rankSubmit) rankSubmit.hidden = true;
          if (note) {
            note.textContent = '上榜了，第 ' + res.data.rank + ' 名，最高 ' + Number(res.data.best).toLocaleString('zh-CN') + '。';
            note.hidden = false;
          }
          loadRank(name, 1);
        })
        .catch(function () {
          btn.disabled = false;
          if (note) {
            note.textContent = '网络没通，没提交上去。';
            note.hidden = false;
          }
        });
    }

    function shake() {
      boardEl.classList.remove('is-shake');
      void boardEl.offsetWidth;
      boardEl.classList.add('is-shake');
      wait(function () { boardEl.classList.remove('is-shake'); }, 240);
    }

    function linePositions(dir, index) {
      var pos = [];
      for (var i = 0; i < SIZE; i++) {
        if (dir === 'left') pos.push([index, i]);
        else if (dir === 'right') pos.push([index, SIZE - 1 - i]);
        else if (dir === 'up') pos.push([i, index]);
        else pos.push([SIZE - 1 - i, index]);
      }
      return pos;
    }

    function move(dir) {
      if (paused || over || manualPaused) return;
      var moved = false;
      var mergedTiles = [];
      var newGrid = emptyGrid();

      for (var i = 0; i < SIZE; i++) {
        var pos = linePositions(dir, i);
        var seq = [];
        pos.forEach(function (p) {
          var t = grid[p[0]][p[1]];
          if (t) { t.merged = false; seq.push(t); }
        });
        var result = [];
        seq.forEach(function (tile) {
          var last = result[result.length - 1];
          if (last && last.value === tile.value && !last.merged) {
            last.value *= 2;
            last.merged = true;
            score += last.value;
            mergedTiles.push(tile);
            moved = true;
          } else {
            result.push(tile);
          }
        });
        result.forEach(function (tile, idx) {
          var target = pos[idx];
          if (tile.row !== target[0] || tile.col !== target[1]) moved = true;
          tile.row = target[0];
          tile.col = target[1];
          newGrid[target[0]][target[1]] = tile;
          paintTile(tile);
          if (tile.merged) {
            tile.el.classList.add('is-merged');
            wait(function () { tile.el.classList.remove('is-merged'); }, 230);
          }
        });
      }

      if (!moved) {
        shake();
        return;
      }

      grid = newGrid;
      scorePaint();
      moveCount += 1;
      paused = true;

      mergedTiles.forEach(function (tile) {
        tile.row = -1;
        tile.col = -1;
      });

      wait(function () {
        mergedTiles.forEach(function (tile) {
          if (tile.el.parentNode) tile.el.parentNode.removeChild(tile.el);
          var at = tiles.indexOf(tile);
          if (at !== -1) tiles.splice(at, 1);
        });
        addRandomTile();
        paused = false;
        checkUnlocks();
        if (!canMove()) showOver();
      }, 140);
    }

    function togglePause() {
      manualPaused = !manualPaused;
      pointerStart = null;
      pauseBtn.textContent = manualPaused ? '继续' : '暂停';
      pauseBtn.setAttribute('aria-pressed', manualPaused ? 'true' : 'false');
    }

    function reset() {
      clearTimers();
      tiles.forEach(function (tile) { if (tile.el.parentNode) tile.el.parentNode.removeChild(tile.el); });
      tiles = [];
      grid = emptyGrid();
      score = 0;
      over = false;
      paused = false;
      manualPaused = false;
      pauseBtn.textContent = '暂停';
      pauseBtn.setAttribute('aria-pressed', 'false');
      toastQueue = [];
      toastBusy = false;
      moveCount = 0;
      if (toastHideId) { window.clearTimeout(toastHideId); toastHideId = null; }
      toast.hidden = true;
      overlay.hidden = true;
      modal.hidden = true;
      if (submitBox) submitBox.hidden = true;
      if (submitNote) submitNote.hidden = true;
      rankSubmitted = false;
      if (rankNote) rankNote.hidden = true;
      syncRankSubmit();
      scorePaint();
      addRandomTile();
      addRandomTile();
      paintCards();
      startEncouragement();
    }

    function keyHandler(e) {
      if (paused || manualPaused) return;
      var map = {
        ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
        a: 'left', d: 'right', w: 'up', s: 'down',
        A: 'left', D: 'right', W: 'up', S: 'down',
      };
      var dir = map[e.key];
      if (!dir) return;
      if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
      e.preventDefault();
      move(dir);
    }

    function pointerDown(e) {
      if (paused || manualPaused) return;
      pointerStart = { x: e.clientX, y: e.clientY };
    }

    function pointerUp(e) {
      if (!pointerStart || paused || manualPaused) { pointerStart = null; return; }
      var dx = e.clientX - pointerStart.x;
      var dy = e.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    }

    function modalBackdrop(e) {
      if (e.target === modal) closeModal();
    }

    // 静态槽位
    boardEl.textContent = '';
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        var slot = document.createElement('div');
        slot.className = 'p-slot';
        slot.style.setProperty('--r', r);
        slot.style.setProperty('--c', c);
        boardEl.appendChild(slot);
      }
    }

    on(boardEl, 'pointerdown', pointerDown);
    on(boardEl, 'pointerup', pointerUp);
    on(boardEl, 'pointercancel', function () { pointerStart = null; });
    on(document, 'keydown', keyHandler);
    on(newBtn, 'click', reset);
    on(pauseBtn, 'click', togglePause);
    on(againBtn, 'click', reset);
    on(modalClose, 'click', closeModal);
    on(modal, 'click', modalBackdrop);
    on(rankSend, 'click', function () { submitScore(true); });
    on(sendBtn, 'click', function () { submitScore(false); });
    on(rankName, 'input', function () { if (rankNote) rankNote.hidden = true; });
    on(rankName, 'keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitScore(true);
      }
    });
    on(nameInput, 'keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitScore(false);
      }
    });
    on(rankPrev, 'click', function () { if (rankPage > 1) loadRank(rankMine, rankPage - 1); });
    on(rankNext, 'click', function () { loadRank(rankMine, rankPage + 1); });

    reset();
    loadRank(readJSON(KEY_NAME, '') || '');

    activeCleanup = function () {
      clearTimers();
      if (encourageTimer) window.clearTimeout(encourageTimer);
      encourageTimer = null;
      boundCleanups.forEach(function (fn) { fn(); });
      boundCleanups = [];
      modal.hidden = true;
      toast.hidden = true;
    };
  }

  window.__game2048Init = init;
  window.__game2048Destroy = function () {
    if (activeCleanup) activeCleanup();
    activeCleanup = null;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else if (document.getElementById('play-2048')) {
    init();
  }
})();
