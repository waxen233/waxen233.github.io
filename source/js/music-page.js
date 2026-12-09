(function () {
  'use strict'

  var root = null
  var stage = null
  var listEl = null
  var countEl = null
  var sourceEl = null
  var titleEl = null
  var artistEl = null
  var bgEl = null
  var coverEl = null
  var progressEl = null
  var fillEl = null
  var thumbEl = null
  var timeEl = null
  var durationEl = null
  var toggleBtn = null
  var toggleIcon = null

  var player = null
  var songs = []
  var latest = null
  var currentIndex = -1
  var unsubscribe = null
  var bound = false

  var PLAY_ICON = 'M8 5v14l11-7L8 5z'
  var PAUSE_ICON = 'M8 5h3v14H8V5zm5 0h3v14h-3V5z'

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00'
    var m = Math.floor(sec / 60)
    var s = Math.floor(sec % 60)
    return m + ':' + (s < 10 ? '0' : '') + s
  }

  function coverOf(song) {
    return (song && song.pic) || '/music/covers/default-cover.jpg'
  }

  function setError(message) {
    if (!listEl) return
    listEl.innerHTML = ''
    var p = document.createElement('p')
    p.className = 'music-status'
    p.textContent = message
    listEl.appendChild(p)
  }

  function applyCover(src) {
    if (!src || !bgEl) return
    if (bgEl.getAttribute('data-cover') === src) return
    bgEl.setAttribute('data-cover', src)
    bgEl.style.opacity = '0'
    var probe = new Image()
    probe.onload = function () {
      if (!root || !root.isConnected) return
      bgEl.src = src
      bgEl.style.opacity = ''
    }
    probe.onerror = function () {
      bgEl.src = '/music/covers/default-cover.jpg'
      bgEl.style.opacity = ''
    }
    probe.src = src
    if (coverEl) coverEl.src = src
  }

  function renderList() {
    if (!listEl) return
    listEl.innerHTML = ''
    if (!songs.length) {
      setError('歌单还是空的。等我把歌加进来，这里就会有声音。')
      if (countEl) countEl.textContent = '0 首'
      return
    }

    songs.forEach(function (song, i) {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'music-track'
      btn.setAttribute('data-index', String(i))

      var img = document.createElement('img')
      img.className = 'music-cover'
      img.src = coverOf(song)
      img.alt = ''
      img.loading = 'lazy'
      img.addEventListener('error', function () {
        if (img.src.indexOf('default-cover.jpg') === -1) img.src = '/music/covers/default-cover.jpg'
      })

      var copy = document.createElement('span')
      copy.className = 'music-copy'
      var title = document.createElement('span')
      title.className = 'music-title'
      title.textContent = song.title || song.name || '未命名'
      var artist = document.createElement('span')
      artist.className = 'music-artist'
      artist.textContent = song.artist || '—'
      copy.appendChild(title)
      copy.appendChild(artist)

      var play = document.createElement('span')
      play.className = 'music-play'
      play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7L8 5z"/></svg>'

      var dur = document.createElement('span')
      dur.className = 'music-duration'
      dur.textContent = fmt(song.duration)

      btn.appendChild(img)
      btn.appendChild(copy)
      btn.appendChild(dur)
      btn.appendChild(play)

      btn.addEventListener('click', function (e) {
        e.stopPropagation()
        if (!player) return
        if (i === currentIndex && player.isPlaying()) {
          player.toggle()
        } else {
          player.play(i)
        }
      })

      listEl.appendChild(btn)
    })

    var total = songs.reduce(function (sum, s) { return sum + (Number(s.duration) || 0) }, 0)
    if (countEl) countEl.textContent = songs.length + ' 首 · ' + Math.round(total / 60) + ' 分钟'
  }

  function updateSong(song) {
    if (!song) return
    if (titleEl) titleEl.textContent = song.title || song.name || '未命名'
    if (artistEl) artistEl.textContent = song.artist || '—'
    applyCover(coverOf(song))
    if (toggleBtn) toggleBtn.setAttribute('aria-label', '播放')
  }

  function apply(st) {
    if (!st || !root || !root.isConnected) return
    latest = st

    var song = st.song || songs[st.index] || null
    var index = typeof st.index === 'number' ? st.index : -1
    if (song && (index !== currentIndex || !coverEl.src)) {
      currentIndex = index
      updateSong(song)
    }

    if (stage) stage.setAttribute('data-playing', st.playing ? '1' : '0')
    if (toggleBtn) toggleBtn.setAttribute('aria-label', st.playing ? '暂停' : '播放')
    if (toggleIcon) toggleIcon.setAttribute('d', st.playing ? PAUSE_ICON : PLAY_ICON)

    var dur = Number(st.duration) || Number(song && song.duration) || 0
    var t = Number(st.time) || 0
    if (dur) t = Math.min(t, dur)
    if (timeEl) timeEl.textContent = fmt(t)
    if (durationEl) durationEl.textContent = dur ? fmt(dur) : '--:--'
    var pct = dur ? Math.max(0, Math.min(100, (t / dur) * 100)) : 0
    if (fillEl) fillEl.style.width = pct + '%'
    if (thumbEl) thumbEl.style.left = pct + '%'
    if (progressEl) progressEl.setAttribute('aria-valuenow', String(Math.round(pct)))

    if (listEl) {
      var rows = listEl.querySelectorAll('.music-track')
      for (var i = 0; i < rows.length; i++) {
        rows[i].classList.toggle('is-active', Number(rows[i].getAttribute('data-index')) === index)
      }
    }
  }

  function seekAt(clientX) {
    if (!player || !progressEl || !latest) return
    var dur = Number(latest.duration) || Number(latest.song && latest.song.duration) || 0
    if (!dur) return
    var rect = progressEl.getBoundingClientRect()
    var ratio = rect.width ? (clientX - rect.left) / rect.width : 0
    ratio = Math.max(0, Math.min(1, ratio))
    player.seek(ratio * dur)
  }

  function bind() {
    if (bound) return
    bound = true

    var prev = document.getElementById('music-prev')
    var next = document.getElementById('music-next')
    var random = document.getElementById('music-random')

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation()
        if (!player) return
        if (!latest || !latest.song) player.play(0)
        else player.toggle()
      })
    }
    if (prev) prev.addEventListener('click', function (e) { e.stopPropagation(); if (player) player.prev() })
    if (next) next.addEventListener('click', function (e) { e.stopPropagation(); if (player) player.next() })
    if (random) {
      random.addEventListener('click', function (e) {
        e.stopPropagation()
        if (!player || !songs.length) return
        var i = Math.floor(Math.random() * songs.length)
        if (songs.length > 1 && i === currentIndex) i = (i + 1) % songs.length
        player.play(i)
      })
    }

    if (progressEl) {
      progressEl.addEventListener('click', function (e) { seekAt(e.clientX) })
      progressEl.addEventListener('keydown', function (e) {
        if (!latest) return
        var dur = Number(latest.duration) || Number(latest.song && latest.song.duration) || 0
        if (!dur) return
        var t = Number(latest.time) || 0
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); player && player.seek(Math.min(dur, t + 5)) }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); player && player.seek(Math.max(0, t - 5)) }
      })
    }
  }

  function waitForPlayer(done) {
    var tries = 0
    function tick() {
      if (!root || !root.isConnected) return
      if (window.__sitePlayer) { done(window.__sitePlayer); return }
      if (++tries > 100) { setError('播放器还没有准备好，刷新页面试试。'); return }
      window.setTimeout(tick, 100)
    }
    tick()
  }

  function renderSource(meta) {
    if (!sourceEl) return
    sourceEl.textContent = ''
    if (!meta || !meta.playlistName) return
    var link = document.createElement('a')
    link.href = meta.haloUrl || 'https://halo.waxen233.top/music'
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = 'Halo 歌单「' + meta.playlistName + '」'
    sourceEl.appendChild(document.createTextNode('来自 '))
    sourceEl.appendChild(link)
    if (meta.playlistTotal && meta.playableTotal) {
      sourceEl.appendChild(document.createTextNode(' · 本地可播放 ' + meta.playableTotal + ' / ' + meta.playlistTotal))
    }
  }

  function init() {
    root = document.getElementById('music-app')
    if (!root) {
      if (unsubscribe) { unsubscribe(); unsubscribe = null }
      return
    }
    if (root.getAttribute('data-music-bound') === '1') return
    root.setAttribute('data-music-bound', '1')

    stage = document.getElementById('music-stage')
    listEl = document.getElementById('music-list')
    countEl = document.getElementById('music-count')
    sourceEl = document.getElementById('music-source')
    titleEl = document.getElementById('music-title')
    artistEl = document.getElementById('music-artist')
    bgEl = document.getElementById('music-bg')
    coverEl = document.getElementById('music-cover-lg')
    progressEl = document.getElementById('music-progress')
    fillEl = document.getElementById('music-progress-fill')
    thumbEl = document.getElementById('music-progress-thumb')
    timeEl = document.getElementById('music-time')
    durationEl = document.getElementById('music-duration')
    toggleBtn = document.getElementById('music-toggle')
    toggleIcon = document.getElementById('music-toggle-icon')

    bound = false
    bind()

    if (unsubscribe) { unsubscribe(); unsubscribe = null }

    var listPromise = fetch('/music/list.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
    var metaPromise = fetch('/music/meta.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null })
      .catch(function () { return null })
    Promise.all([listPromise, metaPromise])
      .then(function (result) {
        var data = result[0]
        songs = Array.isArray(data) ? data : []
        renderSource(result[1])
        renderList()
        waitForPlayer(function (p) {
          player = p
          unsubscribe = p.subscribe(apply)
          root.setAttribute('data-loaded', '1')
          if (latest) apply(latest)
        })
      })
      .catch(function () {
        setError('歌单没有读出来，稍后刷新一下。')
        if (countEl) countEl.textContent = '读取失败'
      })
  }

  window.__musicInit = init
  window.__musicCleanup = function () {
    if (unsubscribe) { unsubscribe(); unsubscribe = null }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.setTimeout(init, 0) })
  else init()
})()
