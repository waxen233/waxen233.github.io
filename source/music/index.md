---
title: 音乐
date: 2026-12-09 19:00:00
type: page
comments: false
---

<div id="music-app" class="music-app" data-loaded="0">
  <section class="music-stage" id="music-stage" data-playing="0" aria-label="正在播放">
    <img class="music-bg" id="music-bg" src="/music/covers/default-cover.jpg" alt="">
    <div class="music-stage-inner">
      <div class="music-art" aria-hidden="true">
        <div class="music-vinyl"></div>
        <img class="music-cover-lg" id="music-cover-lg" src="/music/covers/default-cover.jpg" alt="">
      </div>
      <div class="music-now">
        <p class="music-eyebrow">正在播放</p>
        <h2 class="music-now-title" id="music-title">正在读取…</h2>
        <p class="music-now-artist" id="music-artist">—</p>
        <div class="music-progress" id="music-progress" role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="music-progress-fill" id="music-progress-fill"></div>
          <span class="music-progress-thumb" id="music-progress-thumb"></span>
        </div>
        <div class="music-time">
          <span id="music-time">0:00</span>
          <span id="music-duration">--:--</span>
        </div>
        <div class="music-controls">
          <button class="music-control" id="music-prev" type="button" aria-label="上一首">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6V5zm12 0v14L9 12l9-7z"/></svg>
          </button>
          <button class="music-control music-play-btn" id="music-toggle" type="button" aria-label="播放">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path id="music-toggle-icon" d="M8 5v14l11-7L8 5z"/></svg>
          </button>
          <button class="music-control" id="music-next" type="button" aria-label="下一首">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2V5zM6 5v14l9-7L6 5z"/></svg>
          </button>
          <button class="music-random" id="music-random" type="button">随机一首</button>
        </div>
      </div>
    </div>
  </section>

  <div class="music-shelf">
    <div class="music-shelf-head">
      <h2 class="music-shelf-title">歌单</h2>
      <span class="music-count" id="music-count">正在读取…</span>
    </div>
    <p class="music-source" id="music-source"></p>
    <div class="music-list" id="music-list">
      <p class="music-status">正在读取…</p>
    </div>
  </div>
</div>
