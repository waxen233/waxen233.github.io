---
title: 小游戏
date: 2026-12-11 20:00:00
type: page
comments: false
---

<link rel="stylesheet" href="/css/minigame-2048.css?v=4f80a805">

<div id="play-2048" class="play-2048">
  <header class="p-kicker">
    <span>CHIHAYA ANON / 2048</span>
    <span class="p-kicker-note">把数字叠到 2048，去见她。</span>
  </header>

  <h1 class="p-title">即使迷茫，<br>也要继续前进。</h1>
  <p class="p-lead">方向键、WASD，或者直接在棋盘上滑。</p>

  <div class="p-toolbar">
    <div class="p-score">
      <span>分数</span>
      <strong id="p-score">0</strong>
    </div>
    <div class="p-score">
      <span>最高</span>
      <strong id="p-best">0</strong>
    </div>
    <button type="button" id="p-new" class="p-new">新游戏</button>
    <button type="button" id="p-pause" class="p-pause" aria-pressed="false">暂停</button>
  </div>

  <div class="p-stage">
    <div id="p-board" class="p-board" tabindex="0" aria-label="2048 棋盘"></div>
    <div id="p-overlay" class="p-overlay" hidden>
      <p id="p-overlay-title">这局到这里了。</p>
      <p id="p-overlay-text">再来一次，或者先看看已经解锁的东西。</p>
      <button type="button" id="p-again" class="p-again">再来一局</button>
      <div class="p-submit" id="p-submit" hidden>
        <input id="p-name" class="p-name" type="text" maxlength="12" placeholder="留个名字" autocomplete="off">
        <button type="button" id="p-send" class="p-send">上榜</button>
      </div>
      <p class="p-submit-note" id="p-submit-note" hidden></p>
    </div>
    <div id="p-stickers" class="p-stickers" aria-hidden="true"></div>
    <div id="p-toast" class="p-toast" hidden aria-live="polite">
      <img id="p-toast-img" class="p-toast-img" alt="" hidden>
      <div class="p-toast-body">
        <p id="p-toast-kicker" class="p-toast-kicker"></p>
        <p id="p-toast-text" class="p-toast-text"></p>
        <a id="p-toast-link" class="p-toast-link" href="/mygo/" data-no-swup hidden>前往 MyGO!!!!! 彩蛋站 →</a>
      </div>
    </div>
  </div>

  <p class="p-help">方向键 / WASD / 滑动，同数相撞会合并</p>

  <section class="p-rank" id="p-rank" hidden aria-label="排行榜">
    <div class="p-collection-head">
      <span>排行榜</span>
      <span class="p-rank-note" id="p-rank-note">前 10 名</span>
    </div>
    <ol class="p-rank-list" id="p-rank-list"></ol>
    <p class="p-rank-empty" id="p-rank-empty">还没有人上榜。</p>
    <div class="p-rank-submit" id="p-rank-submit" hidden>
      <input id="p-rank-name" class="p-name" type="text" maxlength="12" placeholder="留个名字" autocomplete="off">
      <button type="button" id="p-rank-send" class="p-send">把这一局记上去</button>
    </div>
    <p class="p-submit-note" id="p-rank-note-msg" hidden></p>
    <div class="p-rank-pager" id="p-rank-pager" hidden>
      <button type="button" id="p-rank-prev" class="p-rank-btn">上一页</button>
      <span class="p-rank-page" id="p-rank-page">第 1 页</span>
      <button type="button" id="p-rank-next" class="p-rank-btn">下一页</button>
    </div>
  </section>

  <section class="p-collection" aria-label="回忆收集" hidden>
    <div class="p-collection-head">
      <span>回忆</span>
    </div>
    <div id="p-cards" class="p-cards"></div>
  </section>

  <p class="p-credit">
    玩法参考 <a href="https://github.com/gabrielecirulli/2048" target="_blank" rel="noopener">2048</a>（Gabriele Cirulli，MIT）
  </p>
</div>

<div id="p-modal" class="p-modal" hidden>
  <div class="p-modal-card" role="dialog" aria-modal="true" aria-labelledby="p-modal-title">
    <button type="button" id="p-modal-close" class="p-modal-close" aria-label="关闭">×</button>
    <img id="p-modal-img" class="p-modal-img" alt="">
    <div class="p-modal-body">
      <p id="p-modal-kicker" class="p-modal-kicker">解锁</p>
      <h2 id="p-modal-title" class="p-modal-title"></h2>
      <p id="p-modal-text" class="p-modal-text"></p>
      <a id="p-modal-link" class="p-modal-link" href="/mygo/" data-no-swup hidden>前往 MyGO!!!!! 彩蛋站 →</a>
    </div>
  </div>
</div>

<script src="/js/minigame-2048.js?v=32f820f5" defer></script>
