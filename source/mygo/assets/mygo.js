/* MyGO!!!!! 日系杂志特设页交互脚本 */
(function () {
  'use strict'

  var MEMBERS = {
    tomori: {
      idx: 'NO. 01',
      name: '高松 燈',
      jpBg: '高松燈',
      romaji: 'TOMORI TAKAMATSU',
      role: 'VOCAL / 主唱与作词',
      img: 'img/char-tomori.webp',
      color: '#4c96bd',
      rgb: '76, 150, 189',
      quote: '「只要迷路着，也要往前迈步」',
      bio: '收集创可贴、落叶与小石子的少女。不太擅长和世界对齐频率，却把所有笨拙的真心写进歌词里，唱成足以把散落之人重新召回舞台的呐喊。',
      note: '雨天笔记本里的词句，每一页都写给不想再次走散的五个人。'
    },
    anon: {
      idx: 'NO. 02',
      name: '千早 愛音',
      jpBg: '千早愛音',
      romaji: 'ANON CHIHAYA',
      role: 'GUITAR / 吉他手',
      img: 'img/char-anon.webp',
      color: '#e66d85',
      rgb: '230, 109, 133',
      quote: '「迷子でもいい、迷子でも進め」',
      bio: '会爱慕虚荣，也会偷偷躲起来练琴。明明最怕尴尬和冷场，却总是在所有人快要走散的时候，伸手把大家重新拉回同一个排练室。',
      note: '嘴上总想着当乐队门面，真正紧要的关头却永远站在大家身后托底。'
    },
    rana: {
      idx: 'NO. 03',
      name: '要 楽奈',
      jpBg: '要楽奈',
      romaji: 'RANA KANAME',
      role: 'LEAD GUITAR / 主音吉他',
      img: 'img/char-rana.webp',
      color: '#4cae64',
      rgb: '76, 174, 100',
      quote: '「有趣的女人」',
      bio: '像野猫一样自由出入 LIVE HOUSE 的天才吉他手。只在乎抹茶芭菲和真正动人的声音，用一把吉他劈开沉闷的空气。',
      note: '不按常理出牌的野性音色，也是最早认出灯的歌声的那个人。'
    },
    soyo: {
      idx: 'NO. 04',
      name: '長崎 そよ',
      jpBg: '長崎そよ',
      romaji: 'SOYO NAGASAKI',
      role: 'BASS / 贝斯手',
      img: 'img/char-soyo.webp',
      color: '#d49b35',
      rgb: '212, 155, 53',
      quote: '「为什么要演奏春日影！」',
      bio: '温柔体贴的面具下藏着对旧日归宿最深的执念。经历过崩溃与坦白后，她不再只看着过去，而是用沉稳的贝斯托住当下这支五人乐队。',
      note: '卸下完美的微笑以后，真正属于她的低音声部才刚刚开始响起。'
    },
    taki: {
      idx: 'NO. 05',
      name: '椎名 立希',
      jpBg: '椎名立希',
      romaji: 'TAKI SHIINA',
      role: 'DRUMS / 鼓手与作曲',
      img: 'img/char-taki.webp',
      color: '#6a67a6',
      rgb: '106, 103, 166',
      quote: '「灯的歌词，由我来谱成曲」',
      bio: '嘴硬心软的深夜作曲人。总是把焦虑和压力扛在自己肩上，却比任何人都珍惜灯的每一句词，用最用力的鼓点为乐队定下节拍。',
      note: '在 RiNG 兼职到深夜，心里装的永远是下一首新曲的编排。'
    }
  }

  var TRACKS = [
    { title: '春日影', sub: 'TRACK 01 / 记忆与执念的起点', src: '/music/' + encodeURIComponent('春日影 - MyGO!!!!!.mp3') },
    { title: '猛独が襲う', sub: 'TRACK 02 / 撕裂孤独的疾走呐喊', src: '/music/' + encodeURIComponent('猛独が襲う - MyGO!!!!!.mp3') },
    { title: 'エガクミライ', sub: 'TRACK 03 / 迷茫之后描绘的未来', src: '/music/' + encodeURIComponent('エガクミライ - MyGO!!!!!.mp3') },
    { title: '静降想', sub: 'TRACK 04 / 深夜雨落时的低语', src: '/music/' + encodeURIComponent('静降想 - MyGO!!!!!.mp3') }
  ]

  var activeRgb = MEMBERS.tomori.rgb

  /* ---- 1. 成员跨页切换与应援色印染 ---- */
  function selectMember(key) {
    var m = MEMBERS[key]
    if (!m) return
    activeRgb = m.rgb
    document.documentElement.style.setProperty('--accent', m.color)
    document.documentElement.style.setProperty('--accent-rgb', m.rgb)

    document.querySelectorAll('.ink-chip').forEach(function (el) { el.classList.toggle('is-active', el.dataset.member === key) })
    document.querySelectorAll('.m-tab').forEach(function (el) { el.classList.toggle('is-active', el.dataset.member === key) })

    var img = document.getElementById('feat-img')
    if (img && img.getAttribute('src') !== m.img) {
      img.classList.add('is-switching')
      setTimeout(function () {
        img.src = m.img
        img.alt = m.name
        img.classList.remove('is-switching')
      }, 150)
    }

    var map = [
      ['feat-jp-bg', m.jpBg],
      ['feat-idx', m.idx],
      ['feat-role', m.role],
      ['feat-name', m.name],
      ['feat-romaji', m.romaji],
      ['feat-quote', m.quote],
      ['feat-bio', m.bio],
      ['feat-note', m.note]
    ]
    map.forEach(function (pair) {
      var el = document.getElementById(pair[0])
      if (el) el.textContent = pair[1]
    })
  }

  document.querySelectorAll('[data-member]').forEach(function (el) {
    el.addEventListener('click', function () { selectMember(el.dataset.member) })
  })

  /* ---- 2. 原生轻快滚动 + 进度条 + 平滑锚点 ---- */
  var progressBar = document.getElementById('scroll-progress-bar')
  function updateScrollBar() {
    if (!progressBar) return
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    progressBar.style.width = Math.min(100, Math.max(0, (window.scrollY / max) * 100)).toFixed(2) + '%'
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true })
  updateScrollBar()

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var target = document.querySelector(a.getAttribute('href'))
      if (target) {
        e.preventDefault()
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  })

  /* ---- 3. GSAP 首屏轻盈入场 + IntersectionObserver 滚动揭幕 ---- */
  if (window.gsap) {
    window.gsap.from('.hero-vertical-title .v-line', { y: 24, opacity: 0, duration: 0.9, stagger: 0.14, ease: 'power3.out' })
    window.gsap.from('.print-frame', { y: 28, opacity: 0, duration: 1.0, delay: 0.18, ease: 'power3.out' })
  }

  var reveals = document.querySelectorAll('.reveal')
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        }
      })
    }, { threshold: 0.1 })
    reveals.forEach(function (el) { io.observe(el) })
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in') })
  }

  /* ---- 4. 梅雨细雨背景 Canvas（浅纸上极克制的透明雨丝与水圈） ---- */
  var atmoCanvas = document.getElementById('atmo-canvas')
  if (atmoCanvas) {
    var actx = atmoCanvas.getContext('2d')
    var aw = 1, ah = 1, drops = [], rings = []
    function resizeAtmo() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2)
      aw = window.innerWidth; ah = window.innerHeight
      atmoCanvas.width = Math.round(aw * dpr); atmoCanvas.height = Math.round(ah * dpr)
      actx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    for (var i = 0; i < 42; i++) {
      drops.push({ x: Math.random() * 1920, y: Math.random() * 1080, len: 14 + Math.random() * 24, vy: 130 + Math.random() * 180, alpha: 0.08 + Math.random() * 0.14 })
    }
    for (var r = 0; r < 6; r++) {
      rings.push({ x: Math.random() * 1920, y: Math.random() * 1080, phase: Math.random() * 5 })
    }
    window.addEventListener('resize', resizeAtmo)
    resizeAtmo()

    var lastAtmo = performance.now(), tAtmo = 0
    function drawAtmo(now) {
      var dt = Math.min(0.05, (now - lastAtmo) / 1000)
      lastAtmo = now; tAtmo += dt
      actx.clearRect(0, 0, aw, ah)
      actx.lineWidth = 1
      for (var j = 0; j < drops.length; j++) {
        var d = drops[j]
        d.y += d.vy * dt; d.x -= d.vy * 0.12 * dt
        if (d.y > ah + 30) { d.y = -30; d.x = Math.random() * (aw + 180) }
        actx.strokeStyle = 'rgba(' + activeRgb + ',' + d.alpha.toFixed(3) + ')'
        actx.beginPath(); actx.moveTo(d.x, d.y); actx.lineTo(d.x - d.len * 0.12, d.y + d.len); actx.stroke()
      }
      for (var k = 0; k < rings.length; k++) {
        var rg = rings[k], ph = (tAtmo + rg.phase) % 5
        if (ph < 1.8) {
          var f = ph / 1.8
          actx.strokeStyle = 'rgba(' + activeRgb + ',' + ((1 - f) * 0.16).toFixed(3) + ')'
          actx.beginPath(); actx.arc(rg.x % aw, rg.y % ah, 4 + f * 26, 0, Math.PI * 2); actx.stroke()
        }
      }
      requestAnimationFrame(drawAtmo)
    }
    requestAnimationFrame(drawAtmo)
  }

  /* ---- 5. Web Audio API 实时频谱试听室（Blob URL 缓存，任意拖拽秒跳） ---- */
  var audioEl = new Audio()
  audioEl.crossOrigin = 'anonymous'
  audioEl.preload = 'auto'

  var audioCtx = null, analyser = null, freqData = null
  var currentTrack = 0, isPlaying = false, isSeeking = false, trackLoadSeq = 0
  var blobUrlCache = {}

  var elPlayBtn = document.getElementById('audio-play-btn')
  var elCdDisc = document.getElementById('cd-disc')
  var elTrackTitle = document.getElementById('track-title')
  var elTrackSub = document.getElementById('track-sub')
  var elSeek = document.getElementById('audio-seek')
  var elTimeCur = document.getElementById('time-cur')
  var elTimeDur = document.getElementById('time-dur')
  var elTrackList = document.getElementById('track-list')
  var specCanvas = document.getElementById('spectrum-canvas')
  var sctx = specCanvas ? specCanvas.getContext('2d') : null

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '00:00'
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60)
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
  }

  function setPlayUI(playing) {
    isPlaying = playing
    if (elPlayBtn) elPlayBtn.textContent = playing ? '❚❚' : '▶'
    if (elCdDisc) elCdDisc.classList.toggle('is-spinning', playing)
  }

  function ensureAudioGraph() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {}) ; return }
    var AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    audioCtx = new AC()
    var srcNode = audioCtx.createMediaElementSource(audioEl)
    analyser = audioCtx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.78
    freqData = new Uint8Array(analyser.frequencyBinCount)
    srcNode.connect(analyser)
    analyser.connect(audioCtx.destination)
  }

  function resolvePlayableUrl(src) {
    if (blobUrlCache[src]) return Promise.resolve(blobUrlCache[src])
    return fetch(src)
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.blob() })
      .then(function (blob) { var u = URL.createObjectURL(blob); blobUrlCache[src] = u; return u })
      .catch(function () { return src })
  }

  function selectTrack(idx, autoPlay) {
    currentTrack = (idx + TRACKS.length) % TRACKS.length
    var t = TRACKS[currentTrack], seq = ++trackLoadSeq
    if (elTrackTitle) elTrackTitle.textContent = t.title
    if (elTrackSub) elTrackSub.textContent = t.sub
    if (elSeek) elSeek.value = '0'
    if (elTimeCur) elTimeCur.textContent = '00:00'
    if (elTimeDur) elTimeDur.textContent = '00:00'
    document.querySelectorAll('.track-item').forEach(function (btn, i) { btn.classList.toggle('is-active', i === currentTrack) })
    resolvePlayableUrl(t.src).then(function (playableUrl) {
      if (seq !== trackLoadSeq) return
      audioEl.src = playableUrl
      audioEl.load()
      if (autoPlay) {
        ensureAudioGraph()
        audioEl.play().then(function () { setPlayUI(true) }).catch(function () {})
      } else {
        setPlayUI(false)
      }
    })
  }

  if (elTrackList) {
    TRACKS.forEach(function (t, idx) {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'track-item' + (idx === 0 ? ' is-active' : '')
      btn.innerHTML = '<div><strong>' + t.title + '</strong><span>' + t.sub + '</span></div><span>♪</span>'
      btn.addEventListener('click', function () { selectTrack(idx, true) })
      elTrackList.appendChild(btn)
    })
    selectTrack(0, false)
  }

  if (elPlayBtn) {
    elPlayBtn.addEventListener('click', function () {
      ensureAudioGraph()
      if (audioEl.paused) audioEl.play().then(function () { setPlayUI(true) }).catch(function () {})
      else { audioEl.pause(); setPlayUI(false) }
    })
  }

  audioEl.addEventListener('loadedmetadata', function () { if (elTimeDur) elTimeDur.textContent = fmtTime(audioEl.duration) })
  audioEl.addEventListener('timeupdate', function () {
    if (isSeeking) return
    if (elTimeCur) elTimeCur.textContent = fmtTime(audioEl.currentTime)
    if (elTimeDur) elTimeDur.textContent = fmtTime(audioEl.duration)
    if (elSeek && audioEl.duration) elSeek.value = String((audioEl.currentTime / audioEl.duration) * 100)
  })
  audioEl.addEventListener('ended', function () { selectTrack(currentTrack + 1, true) })

  if (elSeek) {
    function commitSeek() {
      if (isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = Math.max(0, Math.min(audioEl.duration - 0.1, (parseFloat(elSeek.value) / 100) * audioEl.duration))
        if (elTimeCur) elTimeCur.textContent = fmtTime(audioEl.currentTime)
      }
    }
    elSeek.addEventListener('pointerdown', function () { isSeeking = true })
    elSeek.addEventListener('input', function () {
      isSeeking = true
      if (isFinite(audioEl.duration) && audioEl.duration > 0 && elTimeCur) {
        elTimeCur.textContent = fmtTime((parseFloat(elSeek.value) / 100) * audioEl.duration)
      }
    })
    elSeek.addEventListener('change', function () { commitSeek(); isSeeking = false })
    elSeek.addEventListener('pointerup', function () { commitSeek(); isSeeking = false })
  }

  function drawSpectrum(now) {
    if (specCanvas && sctx) {
      var w = specCanvas.clientWidth || 400, h = specCanvas.clientHeight || 108
      var dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (specCanvas.width !== Math.round(w * dpr) || specCanvas.height !== Math.round(h * dpr)) {
        specCanvas.width = Math.round(w * dpr); specCanvas.height = Math.round(h * dpr)
      }
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sctx.clearRect(0, 0, w, h)

      var bars = 40, gap = 4, bw = (w - gap * (bars - 1)) / bars
      if (analyser && isPlaying) analyser.getByteFrequencyData(freqData)
      for (var i = 0; i < bars; i++) {
        var val
        if (analyser && isPlaying && freqData) {
          var ratio = i / (bars - 1)
          var bin = Math.min(freqData.length - 1, Math.floor(1 + Math.pow(ratio, 1.45) * 58))
          val = ((freqData[bin] + freqData[Math.min(freqData.length - 1, bin + 1)]) * 0.5) / 255
        } else {
          val = 0.08 + 0.07 * Math.sin(now * 0.003 + i * 0.35)
        }
        var bh = Math.max(4, val * (h - 8))
        sctx.fillStyle = 'rgba(' + activeRgb + ',' + (0.34 + val * 0.62).toFixed(2) + ')'
        sctx.fillRect(i * (bw + gap), h - bh, bw, bh)
      }
    }
    requestAnimationFrame(drawSpectrum)
  }
  requestAnimationFrame(drawSpectrum)

  /* ---- 6. 3D 彩虹全息闪卡倾角交互（主视觉、成员卡、胶片卡） ---- */
  document.querySelectorAll('.print-frame, .m-tab, .film-card, .feature-spread').forEach(function (card) {
    card.classList.add('holo-card')
    var maxTilt = card.classList.contains('feature-spread') ? 4.5 : 10
    card.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return
      var rect = card.getBoundingClientRect()
      var px = (e.clientX - rect.left) / rect.width
      var py = (e.clientY - rect.top) / rect.height
      var rx = (0.5 - py) * maxTilt
      var ry = (px - 0.5) * maxTilt
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%')
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%')
      card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)'
    })
    card.addEventListener('pointerleave', function () {
      card.style.transform = ''
    })
  })

  /* ---- 7. 35mm 胶片 Lightbox ---- */
  var lightbox = document.getElementById('lightbox')
  var lightboxImg = document.getElementById('lightbox-img')
  document.querySelectorAll('.film-card img').forEach(function (img) {
    img.closest('.film-card').addEventListener('click', function () {
      if (!lightbox || !lightboxImg) return
      lightboxImg.src = img.src; lightboxImg.alt = img.alt; lightbox.hidden = false
    })
  })
  if (lightbox) lightbox.addEventListener('click', function () { lightbox.hidden = true })
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lightbox) lightbox.hidden = true })

  selectMember('tomori')
})()
