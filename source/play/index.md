---
layout: false
title: 星音回廊
comments: false
date: 2026-12-16 12:30:00
---
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#060913">
<meta name="robots" content="noindex">
<title>星音回廊 | waxenのblog</title>
<link rel="icon" href="/img/anon-icon.png">
<link rel="stylesheet" href="/css/play.css?v=d1c8d0ea">
</head>
<body>
<main id="aq-app" class="aq-app">
<canvas id="game-canvas" class="aq-canvas" aria-label="星音回廊画布"></canvas>
<header class="aq-hud-top">
<div class="aq-hud-left">
<a class="aq-pill aq-back" href="/" title="返回博客">返回博客</a>
<div class="aq-status-pill">
<img id="aq-hud-avatar" class="aq-avatar" src="/img/play/chars/anon.webp" alt="角色">
<div class="aq-vitals">
<div class="aq-hp-wrap" aria-label="生命与护盾">
<div class="aq-hp-track">
<div id="aq-hp-lag" class="aq-hp-lag"></div>
<div id="aq-hp-fill" class="aq-hp-fill"></div>
<div id="aq-shield-fill" class="aq-shield-fill"></div>
</div>
<span id="aq-hp-text" class="aq-hp-text">100 / 100</span>
</div>
<div class="aq-xp-wrap" title="拾取怪物掉落的星屑升级获取祝福与遗器">
<span id="aq-lv-text" class="aq-lv-text">LV 1</span>
<div class="aq-xp-track"><div id="aq-xp-fill" class="aq-xp-fill"></div></div>
<span id="aq-xp-num" class="aq-xp-num">0/35</span>
</div>
</div>
</div>
<div class="aq-stage-pill">
<span id="aq-mode-tag" class="aq-mode-tag">普通</span>
<span id="aq-stage-num">1 / 10</span>
<span class="aq-sep">/</span>
<span id="aq-stage-name">月夜星庭</span>
</div>
</div>
<div class="aq-hud-right">
<button id="aq-build-btn" class="aq-pill" type="button" title="查看遗器与星音祝福">构筑 <strong id="aq-boon-count">0</strong></button>
<div class="aq-score-pill" title="当前得分"><span class="aq-score-label">得分</span><span id="aq-score" class="aq-score-val">0</span></div>
<button id="aq-rank-btn" class="aq-pill" type="button">榜单</button>
<button id="aq-mute-btn" class="aq-pill aq-icon-btn" type="button" aria-pressed="false" title="开关音效">声</button>
<button id="aq-restart-btn" class="aq-pill" type="button" title="返回选人重开">重开</button>
</div>
</header>
<div id="aq-timer-pill" class="aq-timer-pill" hidden>
<span id="aq-timer-label">生存倒计时</span>
<strong id="aq-timer-val">00:36</strong>
</div>
<aside id="aq-relic-grid" class="aq-relic-grid" aria-label="右上角遗器装备格"></aside>
<div id="aq-boss-bar" class="aq-boss-bar" hidden>
<div class="aq-boss-head"><span id="aq-boss-name">Boss</span><span id="aq-boss-hp-text">100%</span></div>
<div class="aq-boss-track"><div id="aq-boss-fill" class="aq-boss-fill"></div></div>
</div>
<div class="aq-skill-dock">
<div class="aq-skill-row">
<button id="aq-dash-orb" class="aq-skill-orb aq-dash-orb is-ready" type="button" title="按 Shift / 空格 / 右键 闪避">
<svg class="aq-ult-svg" viewBox="0 0 88 88" aria-hidden="true">
<circle class="aq-ult-track" cx="44" cy="44" r="38"></circle>
<circle id="aq-dash-ring" class="aq-ult-ring aq-dash-ring" cx="44" cy="44" r="38" stroke-dasharray="238.76" stroke-dashoffset="0"></circle>
</svg>
<span class="aq-ult-key">Shift</span>
<span id="aq-dash-pct" class="aq-ult-pct">就绪</span>
<span class="aq-ult-label">闪避</span>
</button>
<button id="aq-ult-orb" class="aq-skill-orb aq-ult-orb" type="button" title="能量随时间积攒，满槽按 Q 或 E 释放大招">
<svg class="aq-ult-svg" viewBox="0 0 88 88" aria-hidden="true">
<circle class="aq-ult-track" cx="44" cy="44" r="38"></circle>
<circle id="aq-ult-ring" class="aq-ult-ring" cx="44" cy="44" r="38" stroke-dasharray="238.76" stroke-dashoffset="238.76"></circle>
</svg>
<span class="aq-ult-key">Q</span>
<span id="aq-ult-pct" class="aq-ult-pct">0%</span>
<span id="aq-ult-label" class="aq-ult-label">星海安可</span>
</button>
</div>
<div id="aq-banner" class="aq-banner">角色在地图限制区内自动锁敌攻击，怪物将从限制线外持续涌入，专注走位、闪避与拾取星屑升级</div>
</div>
<div id="aq-touch" class="aq-touch" aria-hidden="true">
<div id="aq-joy-base" class="aq-joy-base"><div id="aq-joy-knob" class="aq-joy-knob"></div></div>
<div class="aq-touch-btns">
<button id="aq-touch-dash" class="aq-touch-btn aq-touch-dash" type="button">闪避</button>
<button id="aq-touch-ult" class="aq-touch-btn aq-touch-ult" type="button">大招</button>
</div>
</div>
<section id="aq-start-overlay" class="aq-overlay">
<div class="aq-card aq-select-card">
<div class="aq-select-head">
<h1 class="aq-title">星音回廊</h1>
<p class="aq-desc">选一位搭档踏上夜色舞台。角色会自动演奏迎击四周涌来的暗影，拾取星屑汲取力量，在倒计时与强敌之间坚持到终幕。</p>
</div>
<div id="aq-char-grid" class="aq-char-grid">
<button class="aq-char-card is-selected" type="button" data-char="anon" style="--c-accent:#f6a4be;--c-rgb:246,164,190">
<div class="aq-char-art"><img src="/img/play/chars/anon.webp" alt="千早爱音"></div>
<div class="aq-char-body">
<span class="aq-char-role">星光剑舞 / 自动宽弧斩与弹反</span>
<h3>千早爱音</h3>
<p>自动挥动粉色电吉他释放三连星光斩并弹反红刺，第 3 斩发出穿透音符。大招「星海安可」全屏旋风反制弹幕。</p>
<div class="aq-char-stats"><span>生命 100</span><span>移速 均衡</span><span>弹反 强化</span></div>
</div>
</button>
<button class="aq-char-card" type="button" data-char="mutsumi" style="--c-accent:#74d99f;--c-rgb:116,217,159">
<div class="aq-char-art"><img src="/img/play/chars/mutsumi.webp" alt="若叶睦"></div>
<div class="aq-char-body">
<span class="aq-char-role">幽弦游侠 / 自动穿透弦箭</span>
<h3>若叶睦</h3>
<p>自动瞄准连射翡翠穿透羽箭与三叉齐射，闪避原地留下爆炸幻影。大招「静默独奏」全场时停减速并齐射 12 弦。</p>
<div class="aq-char-stats"><span>生命 85</span><span>移速 极快</span><span>暴击 18%</span></div>
</div>
</button>
<button class="aq-char-card" type="button" data-char="sakiko" style="--c-accent:#8ec5ff;--c-rgb:142,197,255">
<div class="aq-char-art"><img src="/img/play/chars/sakiko.webp" alt="丰川祥子"></div>
<div class="aq-char-body">
<span class="aq-char-role">月光键师 / 自动落雷法阵</span>
<h3>丰川祥子</h3>
<p>自动在敌群脚下召唤月光琴键法阵降下落雷音爆并震碎红刺，自带月盾。大招「月下终章」降下 6 道月光天罚。</p>
<div class="aq-char-stats"><span>生命 100+25盾</span><span>爆发 极高</span><span>范围 广域</span></div>
</div>
</button>
</div>
<div class="aq-start-actions">
<button id="aq-start-btn" class="aq-btn aq-btn-primary aq-btn-lg" type="button">以千早爱音登台</button>
<button id="aq-resume-btn" class="aq-btn aq-btn-ghost aq-btn-lg" type="button" hidden>继续已存进度</button>
</div>
<div class="aq-controls-strip"><span>WASD / 摇杆 走位</span><span>自动锁敌攻击</span><span>Shift / 空格 / 右键 闪避</span><span>Q / E 释放大招</span></div>
</div>
</section>
<section id="aq-boon-overlay" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="升级选择遗器或祝福">
<div class="aq-card aq-boon-modal">
<div id="aq-boon-badge" class="aq-badge">星屑升级</div>
<h2 id="aq-boon-title" class="aq-title">汲取一缕回响</h2>
<p class="aq-desc">先点击选中一张卡片（或按 1 / 2 / 3），再点下方「确认选择」以防误触</p>
<div id="aq-boon-grid" class="aq-boon-grid"></div>
<div class="aq-boon-confirm-row">
<button id="aq-boon-confirm" class="aq-btn aq-btn-primary aq-btn-lg" type="button" disabled>请先选择一项</button>
</div>
</div>
</section>
<section id="aq-milestone-overlay" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="十关通关里程碑">
<div class="aq-card aq-end-card">
<div class="aq-badge">第 10 关通关</div>
<h2 class="aq-title">夜湖星幕已启</h2>
<p class="aq-desc">你已坚持通过十幕演出，隐藏彩蛋页已为你开启。当前角色、遗器与祝福已自动保存，可先看彩蛋，或继续踏入更严酷的深渊十幕与无尽星海。</p>
<div class="aq-stats-row">
<div class="aq-stat"><span class="aq-stat-k">当前得分</span><strong id="aq-mile-score" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">当前等级</span><strong id="aq-mile-boons" class="aq-stat-v">LV 1</strong></div>
</div>
<div class="aq-milestone-actions">
<a id="aq-mygo-link" class="aq-btn aq-btn-mygo" href="/mygo/" data-no-swup target="_blank" rel="noopener">前往 MyGO!!!!! 彩蛋站</a>
<button id="aq-continue-hard-btn" class="aq-btn aq-btn-primary" type="button">继续挑战：困难第 11 关</button>
<button id="aq-mile-rank-btn" class="aq-btn aq-btn-ghost" type="button">查看榜单</button>
</div>
</div>
</section>
<section id="aq-end-overlay" class="aq-overlay" hidden aria-live="polite">
<div class="aq-card aq-end-card">
<div id="aq-end-badge" class="aq-badge">演出落幕</div>
<h2 id="aq-end-title" class="aq-title">星光回响</h2>
<p id="aq-end-desc" class="aq-desc"></p>
<div class="aq-stats-row">
<div class="aq-stat"><span class="aq-stat-k">本局得分</span><strong id="aq-end-score" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">历史最高</span><strong id="aq-end-best" class="aq-stat-v">0</strong></div>
</div>
<div class="aq-end-actions">
<button id="aq-again-btn" class="aq-btn aq-btn-primary" type="button">返回选人重来</button>
<button id="aq-open-rank-btn" class="aq-btn aq-btn-ghost" type="button">查看榜单</button>
</div>
<div id="aq-end-mygo-box" class="aq-anon-box" hidden>
<p class="aq-anon-note">隐藏彩蛋页已解锁</p>
<a class="aq-anon-link" href="/mygo/" data-no-swup target="_blank" rel="noopener">前往 MyGO!!!!! 彩蛋站</a>
</div>
</div>
</section>
<section id="aq-build-modal" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="当前遗器与祝福">
<div class="aq-card aq-modal-card">
<div class="aq-modal-head">
<h2>当前遗器与星音祝福</h2>
<button class="aq-close" type="button" data-close="aq-build-modal" aria-label="关闭">×</button>
</div>
<div id="aq-build-summary" class="aq-build-summary"></div>
<div id="aq-build-gear" class="aq-build-gear"></div>
<ul id="aq-build-list" class="aq-build-list"></ul>
</div>
</section>
<section id="aq-rank-modal" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="星音榜单">
<div class="aq-card aq-modal-card">
<div class="aq-modal-head">
<h2>星音榜单</h2>
<button class="aq-close" type="button" data-close="aq-rank-modal" aria-label="关闭">×</button>
</div>
<form id="aq-rank-form" class="aq-rank-form" autocomplete="off">
<input id="aq-name-input" class="aq-input" type="text" maxlength="12" placeholder="留个名字（1 至 12 字）">
<button id="aq-submit-btn" class="aq-btn aq-btn-primary" type="submit">上传最高分</button>
</form>
<p id="aq-rank-msg" class="aq-rank-msg"></p>
<ol id="aq-rank-list" class="aq-rank-list"></ol>
<div class="aq-rank-pager">
<button id="aq-rank-prev" class="aq-pill" type="button">上一页</button>
<span id="aq-rank-page">1 / 1</span>
<button id="aq-rank-next" class="aq-pill" type="button">下一页</button>
</div>
</div>
</section>
</main>
<script src="/js/play.js?v=a91429a7" defer></script>
</body>
</html>
