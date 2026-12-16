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
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#060913">
<meta name="robots" content="noindex">
<title>星音回廊 | waxenのblog</title>
<link rel="icon" href="/img/anon-icon.png">
<link rel="stylesheet" href="/css/play.css?v=24b7209f">
</head>
<body>
<main id="aq-app" class="aq-app">
<canvas id="game-canvas" class="aq-canvas" aria-label="星音回廊画布"></canvas>
<div id="aq-touch-zone" class="aq-touch-zone" aria-hidden="true">
<div id="aq-joy-base" class="aq-joy-base"><div id="aq-joy-knob" class="aq-joy-knob"></div></div>
</div>
<header class="aq-hud-top">
<div class="aq-hud-left">
<div class="aq-status-pill">
<img id="aq-hud-avatar" class="aq-avatar" src="/img/play/chars/anon.webp" alt="角色">
<div class="aq-vitals">
<div class="aq-hp-wrap" aria-label="生命与护盾">
<div class="aq-hp-track">
<div id="aq-hp-lag" class="aq-hp-lag"></div>
<div id="aq-hp-fill" class="aq-hp-fill"></div>
<div id="aq-shield-fill" class="aq-shield-fill"></div>
</div>
<span id="aq-hp-text" class="aq-hp-text">100/100</span>
</div>
<div class="aq-xp-wrap" title="拾取星屑升级">
<span id="aq-lv-text" class="aq-lv-text">LV 1</span>
<div class="aq-xp-track"><div id="aq-xp-fill" class="aq-xp-fill"></div></div>
<span id="aq-xp-num" class="aq-xp-num">0/35</span>
</div>
</div>
</div>
<div class="aq-gold-pill" title="当前星音币"><span class="aq-gold-ico">◈</span><strong id="aq-gold-val">0</strong></div>
<div class="aq-stage-pill">
<span id="aq-mode-tag" class="aq-mode-tag">普通</span>
<span id="aq-stage-num">1/10</span>
<span class="aq-sep">·</span>
<span id="aq-stage-name">月夜星庭</span>
</div>
</div>
<div class="aq-hud-right">
<button id="aq-build-btn" class="aq-pill" type="button" title="查看武装与构筑">武装 <strong id="aq-boon-count">0</strong></button>
<div class="aq-score-pill" title="当前得分"><span class="aq-score-label">分</span><span id="aq-score" class="aq-score-val">0</span></div>
<button id="aq-mute-btn" class="aq-pill aq-icon-btn" type="button" aria-pressed="false" title="一键静音">声</button>
<button id="aq-pause-btn" class="aq-pill aq-pause-btn" type="button" title="暂停 / 设置 (Esc)">❚❚</button>
</div>
</header>
<div id="aq-timer-pill" class="aq-timer-pill" hidden>
<span id="aq-timer-label">生存倒计时</span>
<strong id="aq-timer-val">00:36</strong>
</div>
<div id="aq-next-stage-bar" class="aq-next-stage-bar" hidden>
<button id="aq-quick-next-btn" class="aq-btn aq-btn-primary aq-quick-next-btn" type="button">开始下一关 ▸</button>
</div>
<div id="aq-boss-bar" class="aq-boss-bar" hidden>
<div class="aq-boss-head"><span id="aq-boss-name">Boss</span><span id="aq-boss-hp-text">100%</span></div>
<div class="aq-boss-track"><div id="aq-boss-fill" class="aq-boss-fill"></div></div>
</div>
<div id="aq-clear-banner" class="aq-clear-banner" hidden aria-live="polite">
<div class="aq-clear-stripe">
<strong id="aq-clear-stage-text">STAGE 01 CLEAR!</strong>
<span id="aq-clear-sub-text">星音器材店即将降临舞台中央</span>
</div>
</div>
<div id="aq-stage-intro" class="aq-stage-intro" hidden aria-live="polite">
<strong id="aq-intro-stage-text">STAGE 01</strong>
<span id="aq-intro-sub-text">月夜星庭</span>
</div>
<aside id="aq-relic-grid" class="aq-relic-grid" aria-label="右上角武装装备格"></aside>
<div class="aq-skill-dock">
<div class="aq-skill-row">
<button id="aq-dash-orb" class="aq-skill-orb aq-dash-orb is-ready" type="button" title="Shift / 空格 / 右键 闪避">
<svg class="aq-ult-svg" viewBox="0 0 88 88" aria-hidden="true">
<circle class="aq-ult-track" cx="44" cy="44" r="38"></circle>
<circle id="aq-dash-ring" class="aq-ult-ring aq-dash-ring" cx="44" cy="44" r="38" stroke-dasharray="238.76" stroke-dashoffset="0"></circle>
</svg>
<span id="aq-dash-mask" class="aq-dash-mask" aria-hidden="true"></span>
<span class="aq-ult-key">Shift</span>
<span id="aq-dash-pct" class="aq-ult-pct">就绪</span>
<span class="aq-ult-label">闪避</span>
</button>
<button id="aq-ult-orb" class="aq-skill-orb aq-ult-orb" type="button" title="满充能按 Q / E 释放大招">
<svg class="aq-ult-svg" viewBox="0 0 88 88" aria-hidden="true">
<circle class="aq-ult-track" cx="44" cy="44" r="38"></circle>
<circle id="aq-ult-ring" class="aq-ult-ring" cx="44" cy="44" r="38" stroke-dasharray="238.76" stroke-dashoffset="238.76"></circle>
</svg>
<span class="aq-ult-key">Q</span>
<span id="aq-ult-pct" class="aq-ult-pct">0%</span>
<span id="aq-ult-label" class="aq-ult-label">星海安可</span>
</button>
</div>
</div>
<div id="aq-banner" class="aq-banner">左半屏滑动或 WASD 走位 · 自动锁敌攻击 · Shift 闪避 · Q 大招</div>
<section id="aq-start-overlay" class="aq-overlay">
<div class="aq-card aq-select-card">
<div class="aq-select-head">
<div class="aq-start-top-row">
<a class="aq-pill aq-back" href="/">← 返回博客</a>
<h1 class="aq-title">星音回廊</h1>
<button id="aq-start-rank-btn" class="aq-pill aq-rank-highlight" type="button">★ 星音榜单</button>
</div>
<p class="aq-desc">选择搭档踏上夜色舞台。显眼大武器自动迎击四方怪潮，拾取星屑与金币，过关光临中央器材店武装进阶。</p>
</div>
<div id="aq-char-grid" class="aq-char-grid">
<button class="aq-char-card is-selected" type="button" data-char="anon" style="--c-accent:#f6a4be;--c-rgb:246,164,190">
<div class="aq-char-art"><img src="/img/play/chars/anon.webp" alt="千早爱音"></div>
<div class="aq-char-body">
<span class="aq-char-role">星光大剑 / 三段重斩与劈弹</span>
<h3>千早爱音</h3>
<p>身携巨型霓虹星光大剑，150°宽弧横扫击退、反手回挥与穿透月牙剑气；劈碎弹幕获额外充能，大招巨剑旋风清场。</p>
<div class="aq-char-stats"><span>生命 100</span><span>近中广域</span><span>劈弹充能</span></div>
</div>
</button>
<button class="aq-char-card" type="button" data-char="mutsumi" style="--c-accent:#74d99f;--c-rgb:116,217,159">
<div class="aq-char-art"><img src="/img/play/chars/mutsumi.webp" alt="若叶睦"></div>
<div class="aq-char-body">
<span class="aq-char-role">翡翠长弓 / 穿透连射与和弦齐射</span>
<h3>若叶睦</h3>
<p>翡翠发光长弓实时瞄准，拉弦连射穿透光矢，第 4 击扇形和弦齐射，暴击炸开「断弦」十字痕；大招翡翠箭雨并疾走狂射。</p>
<div class="aq-char-stats"><span>生命 85</span><span>极速暴击</span><span>远程穿透</span></div>
</div>
</button>
<button class="aq-char-card" type="button" data-char="sakiko" style="--c-accent:#8ec5ff;--c-rgb:142,197,255">
<div class="aq-char-art"><img src="/img/play/chars/sakiko.webp" alt="丰川祥子"></div>
<div class="aq-char-body">
<span class="aq-char-role">月光权杖 / 琴键音柱与月盾震波</span>
<h3>丰川祥子</h3>
<p>银白新月权杖配悬浮琴键环，挥杖在怪群展琴键法阵降垂直音柱，第 3 击三连和弦；破盾自爆击退，大招全屏音柱并满盾。</p>
<div class="aq-char-stats"><span>生命 100+25盾</span><span>定点爆发</span><span>破盾防暴毙</span></div>
</div>
</button>
</div>
<div class="aq-start-actions">
<button id="aq-resume-btn" class="aq-btn aq-btn-resume aq-btn-lg" type="button" hidden>继续上次演出</button>
<button id="aq-start-btn" class="aq-btn aq-btn-primary aq-btn-lg" type="button">以千早爱音登台</button>
</div>
<div class="aq-controls-strip"><span>WASD / 左半屏浮动摇杆</span><span>自动锁敌攻击</span><span>Shift / 空格 / 右键 闪避</span><span>Q / E 大招</span><span>Esc 暂停</span></div>
</div>
</section>
<section id="aq-boon-overlay" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="升级选择武装或祝福">
<div class="aq-card aq-boon-modal">
<div class="aq-boon-head">
<div id="aq-boon-badge" class="aq-badge">LV 2 星屑升级</div>
<h2 id="aq-boon-title" class="aq-title">汲取一缕星音回响</h2>
<p class="aq-desc">单击卡片选中并高亮，再次点击同一张卡片即确认领取（键盘 1 / 2 / 3 连按或回车）</p>
</div>
<div id="aq-boon-grid" class="aq-boon-grid"></div>
</div>
</section>
<section id="aq-shop-overlay" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="星音器材店">
<div class="aq-card aq-shop-modal">
<div class="aq-shop-top">
<div class="aq-shop-title-wrap">
<span class="aq-shop-badge">幕间补给</span>
<h2 id="aq-shop-title">星音器材店</h2>
</div>
<div class="aq-shop-status">
<span id="aq-shop-hp" class="aq-shop-chip aq-chip-hp">❤ 100/100</span>
<span id="aq-shop-gold" class="aq-shop-chip aq-chip-gold">◈ 0</span>
<button id="aq-shop-refresh-btn" class="aq-btn aq-btn-ghost aq-shop-refresh" type="button">↻ 刷新 15◈</button>
<button id="aq-shop-close-btn" class="aq-close" type="button" aria-label="暂时关闭商店">×</button>
</div>
</div>
<div id="aq-shop-grid" class="aq-shop-grid"></div>
<div class="aq-shop-bottom">
<div id="aq-shop-owned" class="aq-shop-owned"></div>
<button id="aq-shop-next-btn" class="aq-btn aq-btn-primary aq-shop-next-btn" type="button">进入下一关 ▸</button>
</div>
</div>
</section>
<section id="aq-pause-modal" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="暂停菜单">
<div class="aq-card aq-pause-card">
<div class="aq-modal-head">
<h2>演出暂停</h2>
<button id="aq-pause-close-btn" class="aq-close" type="button" aria-label="继续游戏">×</button>
</div>
<div class="aq-audio-panel">
<div class="aq-audio-row">
<span>全局音频</span>
<button id="aq-pause-mute-btn" class="aq-pill" type="button">声音已开</button>
</div>
<label class="aq-slider-row">
<span>BGM 音量</span>
<input id="aq-bgm-vol" type="range" min="0" max="100" value="65">
<strong id="aq-bgm-vol-val">65%</strong>
</label>
<label class="aq-slider-row">
<span>音效音量</span>
<input id="aq-sfx-vol" type="range" min="0" max="100" value="80">
<strong id="aq-sfx-vol-val">80%</strong>
</label>
</div>
<div class="aq-pause-actions">
<button id="aq-pause-resume-btn" class="aq-btn aq-btn-primary" type="button">继续演出</button>
<button id="aq-pause-rank-btn" class="aq-btn aq-btn-ghost" type="button">查看星音榜单</button>
<button id="aq-pause-restart-btn" class="aq-btn aq-btn-danger" type="button">重新开始（返回选人）</button>
<a class="aq-btn aq-btn-ghost" href="/">返回博客首页</a>
</div>
</div>
</section>
<section id="aq-milestone-overlay" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="十关通关里程碑">
<div class="aq-card aq-end-card aq-mile-card">
<div class="aq-badge">第 10 关通关</div>
<h2 class="aq-title">夜湖星幕已启</h2>
<p class="aq-desc">你已坚持通过十幕演出，隐藏彩蛋页已为你开启。当前武装与状态已自动保存，可先看彩蛋，或继续踏入困难十幕与无尽星海。</p>
<div class="aq-stats-row">
<div class="aq-stat"><span class="aq-stat-k">当前得分</span><strong id="aq-mile-score" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">当前等级</span><strong id="aq-mile-boons" class="aq-stat-v">LV 1</strong></div>
</div>
<div class="aq-milestone-actions">
<a id="aq-mygo-link" class="aq-btn aq-btn-mygo" href="/mygo/" data-no-swup target="_blank" rel="noopener">前往 MyGO!!!!! 彩蛋站</a>
<button id="aq-continue-hard-btn" class="aq-btn aq-btn-primary" type="button">继续挑战：困难第 11 关</button>
<button id="aq-mile-finish-btn" class="aq-btn aq-btn-ghost" type="button">圆满谢幕（查看战报并清档）</button>
<button id="aq-mile-rank-btn" class="aq-btn aq-btn-ghost" type="button">查看榜单</button>
</div>
</div>
</section>
<section id="aq-end-overlay" class="aq-overlay" hidden aria-live="polite">
<div class="aq-card aq-live-report">
<div class="aq-report-left">
<div class="aq-report-head">
<div class="aq-report-title-col">
<div id="aq-end-badge" class="aq-badge">LIVE 结算战报</div>
<h2 id="aq-end-title" class="aq-title">星光回响</h2>
<p id="aq-end-desc" class="aq-desc"></p>
</div>
<div id="aq-end-stamp" class="aq-grade-stamp" aria-label="演出评级">S</div>
</div>
<div class="aq-stats-row aq-stats-quad">
<div class="aq-stat"><span class="aq-stat-k">最终分数</span><strong id="aq-end-score" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">历史最高</span><strong id="aq-end-best" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">总击杀数</span><strong id="aq-end-kills" class="aq-stat-v">0</strong></div>
<div class="aq-stat"><span class="aq-stat-k">存活时间</span><strong id="aq-end-time" class="aq-stat-v">00:00</strong></div>
</div>
<div class="aq-dmg-section">
<div class="aq-dmg-head"><span>本局伤害统计</span><span id="aq-dmg-total">总伤害 0</span></div>
<div id="aq-damage-bars" class="aq-damage-bars"></div>
</div>
</div>
<div class="aq-report-right">
<div class="aq-end-rank-box">
<div class="aq-end-rank-head">
<h3>★ 排行榜速览</h3>
<span id="aq-end-rank-hint" class="aq-end-rank-hint">加载中…</span>
</div>
<ol id="aq-end-rank-preview" class="aq-rank-list aq-rank-compact"></ol>
<form id="aq-end-rank-form" class="aq-rank-form aq-end-rank-form" autocomplete="off">
<input id="aq-end-name-input" class="aq-input" type="text" maxlength="12" placeholder="输入昵称一键上传">
<button id="aq-end-upload-btn" class="aq-btn aq-btn-primary" type="submit">一键上传</button>
</form>
<p id="aq-end-rank-msg" class="aq-rank-msg"></p>
</div>
<div class="aq-end-actions">
<button id="aq-again-btn" class="aq-btn aq-btn-primary" type="button">返回选人重来</button>
<button id="aq-open-rank-btn" class="aq-btn aq-btn-ghost" type="button">完整榜单</button>
</div>
<div id="aq-end-mygo-box" class="aq-anon-box" hidden>
<a class="aq-anon-link" href="/mygo/" data-no-swup target="_blank" rel="noopener">★ 前往已解锁的 MyGO!!!!! 彩蛋站</a>
</div>
</div>
</div>
</section>
<section id="aq-build-modal" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="当前武装与祝福">
<div class="aq-card aq-modal-card">
<div class="aq-modal-head">
<h2>当前武装与器材面板</h2>
<button class="aq-close" type="button" data-close="aq-build-modal" aria-label="关闭">×</button>
</div>
<div id="aq-build-summary" class="aq-build-summary"></div>
<div id="aq-build-gear" class="aq-build-gear"></div>
<ul id="aq-build-list" class="aq-build-list"></ul>
</div>
</section>
<section id="aq-rank-modal" class="aq-overlay" hidden role="dialog" aria-modal="true" aria-label="星音榜单">
<div class="aq-card aq-modal-card aq-rank-card">
<div class="aq-modal-head">
<h2>★ 星音榜单</h2>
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
<script src="/js/play.js?v=24761844" defer></script>
</body>
</html>