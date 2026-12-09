/* 音乐页：渲染本地歌单，点击交给左下角 dock 播放 */
(function () {
  var root = null
  var listEl = null
  var songs = []
  var active = -1

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmt(s) {
    if (!isFinite(s) || s < 0) return '--:--'
    var m = Math.floor(s / 60)
    var x = Math.floor(s % 60)
    return m + ':' + (x < 10 ? '0' : '') + x
  }

  function totalText() {
    var total = songs.reduce(function (n, s) { return n + (Number(s.duration) || 0) }, 0)
    if (!total) return songs.length + ' 首'
    return songs.length + ' 首 · ' + Math.round(total / 60) + ' 分钟'
  }

  function paintActive() {
    if (!listEl) return
    Array.prototype.forEach.call(listEl.querySelectorAll('[data-track]'), function (n) {
      var i = Number(n.getAttribute('data-track'))
      n.classList.toggle('is-active', i === active)
      n.setAttribute('aria-pressed', i === active ? 'true' : 'false')
    })
  }

  function play(i) {
    var p = window.__sitePlayer
    if (!p || typeof p.play !== 'function') return
    if (p.play(i) === false) return
    active = i
    paintActive()
  }

  function render() {
    if (!listEl) return
    if (!songs.length) {
      listEl.innerHTML = '<p class="music-status">歌单还是空的。</p>'
      return
    }

    var head = document.querySelector('#music-app .music-meta')
    if (head) head.textContent = totalText()

    listEl.innerHTML = songs.map(function (s, i) {
      var cover = s.pic
        ? '<img class="music-cover" src="' + esc(s.pic) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        : '<span class="music-cover-fallback" aria-hidden="true">' + esc((s.name || '音')[0]) + '</span>'

      return '<button type="button" class="music-track" data-track="' + i + '" aria-label="播放 ' + esc(s.name || '这首') + '" aria-pressed="false">' +
        cover +
        '<span class="music-copy"><span class="music-title">' + esc(s.name || '未知曲目') + '</span>' +
        '<span class="music-artist">' + esc(s.artist || '未知艺术家') + '</span></span>' +
        '<span class="music-duration">' + fmt(Number(s.duration)) + '</span>' +
        '<span class="music-play" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M5 3.5v9l7-4.5z"/></svg></span>' +
        '</button>'
    }).join('')

    Array.prototype.forEach.call(listEl.querySelectorAll('[data-track]'), function (n) {
      n.addEventListener('click', function (e) {
        e.stopPropagation()
        var i = Number(n.getAttribute('data-track'))
        if (!window.__sitePlayer) return
        if (i === active && window.__sitePlayer.isPlaying && window.__sitePlayer.isPlaying()) {
          window.__sitePlayer.toggle()
        } else {
          play(i)
        }
      })
    })
    paintActive()
  }

  function init() {
    root = document.getElementById('music-app')
    if (!root) return
    listEl = root.querySelector('#music-list')
    if (!listEl) return
    root.setAttribute('data-loaded', '1')

    fetch('/music/list.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('no-list')
        return r.json()
      })
      .then(function (list) {
        songs = Array.isArray(list) ? list : []
        render()
      })
      .catch(function () {
        listEl.innerHTML = '<p class="music-status">歌单暂时没读到。</p>'
      })

    var shuffle = root.querySelector('#music-shuffle')
    if (shuffle) {
      shuffle.addEventListener('click', function (e) {
        e.stopPropagation()
        if (!songs.length) return
        var next = 0
        if (songs.length > 1) {
          next = Math.floor(Math.random() * (songs.length - 1))
          if (next >= active) next += 1
        }
        play(next)
      })
    }
  }

  window.__musicInit = init

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
