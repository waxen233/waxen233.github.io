/* 站内音乐播放器（dock 形态）：默认一颗唱片，点开长成播放条 */
(function () {
  'use strict'

  var API = 'https://api.injahow.cn/meting/'
  var SERVER = 'tencent'
  var PLAYLIST = '9812067108'
  var VOL_KEY = 'player-vol2'
  var POS_KEY = 'player-pos'

  var ICON_VOL_ON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M19 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  var ICON_VOL_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'

  var ICON = {
    vol: ICON_VOL_ON,
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M7 5h2v14H7zM20 5v14l-11-7z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M17 5h2v14h-2zM4 5v14l11-7z"/></svg>'
  }

  var songs = []
  var index = 0
  var audio = null
  var root = null
  var open = false
  var listeners = []
  var paintVolUI = function () {}
  var errorStreak = 0

  function storageGet(key) {
    try { return localStorage.getItem(key) } catch (e) { return null }
  }
  function storageSet(key, val) {
    try { localStorage.setItem(key, val) } catch (e) {}
  }

  function state() {
    var s = songs[index] || null
    return {
      index: index,
      song: s,
      playing: !!audio && !audio.paused,
      time: audio ? audio.currentTime || 0 : 0,
      duration: audio && isFinite(audio.duration) ? audio.duration : 0,
      volume: audio ? audio.volume : 1,
      muted: !!audio && audio.muted
    }
  }

  function notify() {
    if (!listeners.length) return
    var st = state()
    listeners.slice().forEach(function (fn) {
      try { fn(st) } catch (e) {}
    })
  }

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0
    var m = Math.floor(s / 60)
    var x = Math.floor(s % 60)
    return m + ':' + (x < 10 ? '0' : '') + x
  }

  function q(sel) { return root.querySelector(sel) }
  function qa(sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)) }

  function paint() {
    if (!root) return
    var d = audio.duration || 0
    var p = d ? (audio.currentTime / d) * 100 : 0
    qa('.pl-bar-fill').forEach(function (n) { n.style.width = p.toFixed(2) + '%' })
    qa('[data-time]').forEach(function (n) { n.textContent = fmt(audio.currentTime) + ' / ' + fmt(d) })
    notify()
  }

  function syncButton() {
    var playing = !audio.paused
    if (playing) errorStreak = 0
    qa('[data-play]').forEach(function (n) { n.innerHTML = playing ? ICON.pause : ICON.play })
    if (playing) root.setAttribute('data-playing', '')
    else root.removeAttribute('data-playing')
    notify()
  }

  function load(i, autoplay) {
    if (!songs.length) return
    index = (i + songs.length) % songs.length
    var s = songs[index]
    audio.src = s.url
    audio.load()
    qa('[data-title]').forEach(function (n) { n.textContent = s.name || '未知曲目' })
    qa('[data-artist]').forEach(function (n) { n.textContent = s.artist || '' })
    if (s.pic) root.style.setProperty('--dock-cover', 'url("' + s.pic + '")')
    if (autoplay) audio.play().catch(function () {})
    notify()
  }

  function toggle() {
    if (!songs.length) return
    if (!audio.src) { load(index, true); return }
    if (audio.paused) audio.play().catch(function () {})
    else audio.pause()
  }

  var drag = null
  var suppressClick = false

  function build() {
    root.innerHTML =
      '<div class="pl-dock-disc" data-disc></div>' +
      '<div class="pl-dock-body">' +
      '<div class="pl-meta">' +
      '<span class="pl-title" data-title>正在加载…</span>' +
      '<span class="pl-artist" data-artist></span>' +
      '<div class="pl-bar" style="margin-top:7px"><div class="pl-bar-fill"></div></div>' +
      '</div>' +
      '<button class="pl-btn" data-prev aria-label="上一首">' + ICON.prev + '</button>' +
      '<button class="pl-btn pl-play" data-play aria-label="播放 / 暂停">' + ICON.play + '</button>' +
      '<button class="pl-btn" data-next aria-label="下一首">' + ICON.next + '</button>' +
      '<button class="pl-btn pl-vol" data-mute aria-label="静音">' + ICON.vol + '</button>' +
      '<div class="pl-volume" data-vol role="slider" aria-label="音量"><div class="pl-vol-fill"></div><div class="pl-vol-thumb"></div></div>' +
      '</div>'

    var firstOpen = true
    q('[data-disc]').addEventListener('click', function (e) {
      e.stopPropagation()
      if (suppressClick) return
      open = !open
      root.toggleAttribute('data-open', open)
      if (open && firstOpen) {
        firstOpen = false
        toggle()
      }
    })
    qa('[data-play]').forEach(function (n) {
      n.addEventListener('click', function (e) { e.stopPropagation(); toggle() })
    })
    q('[data-prev]').addEventListener('click', function (e) { e.stopPropagation(); load(index - 1, true) })
    q('[data-next]').addEventListener('click', function (e) { e.stopPropagation(); load(index + 1, true) })
    q('.pl-bar').addEventListener('click', function (e) {
      e.stopPropagation()
      var r = this.getBoundingClientRect()
      if (audio.duration) audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration
    })

    /* 音量：自绘滑块 + 越界弹性拉伸 */
    var savedVol = parseFloat(storageGet(VOL_KEY))
    if (!(savedVol >= 0 && savedVol <= 1)) savedVol = 0.35
    var volEl = q('[data-vol]')
    var volFill = q('.pl-vol-fill')
    var volThumb = q('.pl-vol-thumb')
    var muteBtn = q('[data-mute]')
    var volDragging = false

    audio.volume = savedVol

    paintVolUI = function () {
      var muted = audio.muted
      var v = muted ? 0 : audio.volume
      volFill.style.width = (v * 100).toFixed(2) + '%'
      volThumb.style.left = (v * 100).toFixed(2) + '%'
      muteBtn.innerHTML = (muted || v === 0) ? ICON_VOL_OFF : ICON_VOL_ON
    }

    function setVol(v, save) {
      v = Math.max(0, Math.min(1, v))
      audio.muted = false
      audio.volume = v
      if (save) storageSet(VOL_KEY, String(v))
      paintVolUI()
    }

    function stretch(over) {
      var k = 1 + Math.min(0.12, Math.abs(over) * 0.35)
      volThumb.style.transform = 'translate(-50%, -50%) scale(' + k.toFixed(3) + ')'
      volEl.classList.toggle('is-over', Math.abs(over) > 0.001)
    }

    function volFromX(clientX) {
      var r = volEl.getBoundingClientRect()
      var raw = (clientX - r.left) / r.width
      stretch(raw < 0 ? raw : (raw > 1 ? raw - 1 : 0))
      return Math.max(0, Math.min(1, raw))
    }

    function onVolMove(e) {
      if (!volDragging) return
      setVol(volFromX(e.clientX), false)
    }
    function onVolUp() {
      volDragging = false
      storageSet(VOL_KEY, String(audio.volume))
      volEl.classList.remove('is-over')
      volThumb.style.transform = 'translate(-50%, -50%) scale(1)'
      window.removeEventListener('pointermove', onVolMove)
      window.removeEventListener('pointerup', onVolUp)
    }

    volEl.addEventListener('pointerdown', function (e) {
      e.stopPropagation()
      volDragging = true
      setVol(volFromX(e.clientX), true)
      window.addEventListener('pointermove', onVolMove)
      window.addEventListener('pointerup', onVolUp)
    })
    volEl.addEventListener('click', function (e) { e.stopPropagation() })

    muteBtn.addEventListener('click', function (e) {
      e.stopPropagation()
      audio.muted = !audio.muted
      paintVolUI()
    })
    paintVolUI()

    document.addEventListener('click', function (e) {
      if (!open) return
      if (e.target && e.target.closest && e.target.closest('#music-app')) return
      if (!root.contains(e.target)) {
        open = false
        root.removeAttribute('data-open')
      }
    })
  }

  /* ---------- 拖动 ---------- */
  function clampPos(l, t) {
    var w = root.offsetWidth
    var h = root.offsetHeight
    var maxL = Math.max(0, window.innerWidth - w - 8)
    var maxT = Math.max(0, window.innerHeight - h - 8)
    return [Math.min(Math.max(8, l), maxL), Math.min(Math.max(8, t), maxT)]
  }

  function applyPos(l, t) {
    root.style.left = l + 'px'
    root.style.top = t + 'px'
    root.style.bottom = 'auto'
  }

  function savePos() {
    storageSet(POS_KEY, JSON.stringify({
      l: parseInt(root.style.left, 10) || 22,
      t: parseInt(root.style.top, 10) || 0
    }))
  }

  function restorePos() {
    var raw = storageGet(POS_KEY)
    if (!raw) return
    try {
      var p = JSON.parse(raw)
      var r = root.getBoundingClientRect()
      var c = clampPos(p.l, p.t !== undefined ? p.t : r.top)
      applyPos(c[0], c[1])
    } catch (e) {}
  }

  function makeDraggable() {
    root.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return
      if (e.target.closest('.pl-btn, .pl-bar, .pl-volume, .pl-vol')) return
      var r = root.getBoundingClientRect()
      drag = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false }
      suppressClick = false
      root.style.cursor = 'grabbing'
    })

    window.addEventListener('pointermove', function (e) {
      if (!drag) return
      var dx = e.clientX - drag.x
      var dy = e.clientY - drag.y
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true
      if (!drag.moved) return
      var c = clampPos(drag.l + dx, drag.t + dy)
      applyPos(c[0], c[1])
      suppressClick = true
    })

    window.addEventListener('pointerup', function () {
      if (!drag) return
      var wasMoved = drag.moved
      drag = null
      root.style.cursor = ''
      if (wasMoved) savePos()
      setTimeout(function () { suppressClick = false }, 0)
    })

    window.addEventListener('pointercancel', function () {
      drag = null
      root.style.cursor = ''
    })

    window.addEventListener('resize', function () {
      if (!root.style.left) return
      var c = clampPos(parseInt(root.style.left, 10) || 22, parseInt(root.style.top, 10) || 0)
      applyPos(c[0], c[1])
    })
  }

  function boot() {
    root = document.getElementById('site-player')
    if (!root) return

    audio = new Audio()
    audio.preload = 'auto'
    audio.setAttribute('aria-hidden', 'true')
    document.body.appendChild(audio)
    audio.addEventListener('timeupdate', paint)
    audio.addEventListener('loadedmetadata', paint)
    audio.addEventListener('play', syncButton)
    audio.addEventListener('pause', syncButton)
    audio.addEventListener('ended', function () { load(index + 1, true) })
    audio.addEventListener('error', function () {
      if (!songs.length || audio.paused) return
      errorStreak += 1
      if (errorStreak < Math.min(3, songs.length)) load(index + 1, true)
    })

    build()
    restorePos()
    makeDraggable()

    window.__sitePlayer = {
      play: function (i) {
        if (!songs.length) return false
        open = true
        root.setAttribute('data-open', '')
        load(i, true)
        return true
      },
      toggle: toggle,
      next: function () { load(index + 1, true) },
      prev: function () { load(index - 1, true) },
      seek: function (t) {
        if (!audio || !isFinite(t)) return
        var d = audio.duration || 0
        audio.currentTime = Math.max(0, Math.min(t, d || t))
        notify()
      },
      setVolume: function (v) {
        if (!audio || !isFinite(v)) return
        v = Math.max(0, Math.min(1, v))
        audio.volume = v
        audio.muted = false
        storageSet(VOL_KEY, String(v))
        paintVolUI()
        notify()
      },
      current: function () { return index },
      isPlaying: function () { return !!audio && !audio.paused },
      list: function () { return songs.slice() },
      getState: state,
      subscribe: function (fn) {
        if (typeof fn !== 'function') return function () {}
        listeners.push(fn)
        fn(state())
        return function () {
          var i = listeners.indexOf(fn)
          if (i >= 0) listeners.splice(i, 1)
        }
      }
    }

    /* 优先本地清单（source/music/list.json），失败退回 Meting 歌单 */
    fetch('/music/list.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('no-list')
        return r.json()
      })
      .then(function (list) {
        if (!Array.isArray(list) || !list.length) throw new Error('empty')
        songs = list
        load(0, false)
      })
      .catch(function () {
        return fetch(API + '?server=' + SERVER + '&type=playlist&id=' + PLAYLIST)
          .then(function (r) { return r.json() })
          .then(function (data) {
            songs = (data && data.data) || data || []
            if (!songs.length) throw new Error('empty')
            load(0, false)
          })
          .catch(function () {
            qa('[data-title]').forEach(function (n) { n.textContent = '暂无歌单' })
          })
      })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})()
