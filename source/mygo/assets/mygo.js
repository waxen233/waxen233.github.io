/* MyGO!!!!! 独立彩蛋站交互与动效引擎 */
(function () {
  'use strict'

  var MEMBERS = {
    tomori: {
      name: '高松 燈',
      role: 'Vocal / 主唱与作词',
      color: '#77bbdd',
      rgb: '119, 187, 221',
      title: '「只要迷路着，也要往前迈步」',
      bio: '收集创可贴、落叶与小石子的少女。不太擅长和世界对齐频率，却把所有笨拙的真心写进歌词里，唱成足以把散落之人重新召回舞台的呐喊。'
    },
    anon: {
      name: '千早 愛音',
      role: 'Guitar / 吉他手',
      color: '#ff8899',
      rgb: '255, 136, 153',
      title: '「迷子でもいい、迷子でも進め」',
      bio: '会爱慕虚荣，也会偷偷躲起来练琴。明明最怕尴尬和冷场，却总是在所有人快要走散的时候，伸手把大家重新拉回同一个排练室。'
    },
    rana: {
      name: '要 楽奈',
      role: 'Guitar / 主音吉他',
      color: '#77dd77',
      rgb: '119, 221, 119',
      title: '「有趣的女人」',
      bio: '像野猫一样自由出入 LIVE HOUSE 的天才吉他手。只在乎抹茶芭菲和真正动人的声音，用一把吉他劈开沉闷的空气。'
    },
    soyo: {
      name: '長崎 そよ',
      role: 'Bass / 贝斯手',
      color: '#ffdd88',
      rgb: '255, 221, 136',
      title: '「为什么要演奏春日影！」',
      bio: '温柔体贴的面具下藏着对旧日归宿最深的执念。经历过崩溃与坦白后，她不再只看着过去，而是用沉稳的贝斯托住当下这支五人乐队。'
    },
    taki: {
      name: '椎名 立希',
      role: 'Drums / 鼓手与作曲',
      color: '#8e8ecf',
      rgb: '142, 142, 207',
      title: '「灯的歌词，由我来谱成曲」',
      bio: '嘴硬心软的深夜作曲人。总是把焦虑和压力扛在自己肩上，却比任何人都珍惜灯的每一句词，用最用力的鼓点为乐队定下节拍。'
    }
  }

  var TRACKS = [
    {
      title: '春日影',
      sub: 'MyGO!!!!! / 记忆与执念的起点',
      src: '/music/' + encodeURIComponent('春日影 - MyGO!!!!!.mp3')
    },
    {
      title: '猛独が襲う',
      sub: 'MyGO!!!!! / 撕裂孤独的疾走呐喊',
      src: '/music/' + encodeURIComponent('猛独が襲う - MyGO!!!!!.mp3')
    },
    {
      title: 'エガクミライ',
      sub: 'MyGO!!!!! / 迷茫之后描绘的未来',
      src: '/music/' + encodeURIComponent('エガクミライ - MyGO!!!!!.mp3')
    },
    {
      title: '静降想',
      sub: 'MyGO!!!!! / 深夜雨落时的低语',
      src: '/music/' + encodeURIComponent('静降想 - MyGO!!!!!.mp3')
    }
  ]

  var activeRgb = MEMBERS.tomori.rgb

  /* ---- 1. 成员应援色主题切换 ---- */
  function setMemberTheme(key) {
    var m = MEMBERS[key]
    if (!m) return
    activeRgb = m.rgb
    document.documentElement.style.setProperty('--accent', m.color)
    document.documentElement.style.setProperty('--accent-rgb', m.rgb)

    document.querySelectorAll('.color-chip').forEach(function (el) {
      el.classList.toggle('is-active', el.dataset.member === key)
    })
    document.querySelectorAll('.member-card').forEach(function (el) {
      el.classList.toggle('is-active', el.dataset.member === key)
    })

    var tag = document.getElementById('spot-tag')
    var title = document.getElementById('spot-title')
    var bio = document.getElementById('spot-bio')
    if (tag) tag.textContent = m.name + ' / ' + m.role
    if (title) title.textContent = m.title
    if (bio) bio.textContent = m.bio
  }

  document.querySelectorAll('[data-member]').forEach(function (el) {
    el.addEventListener('click', function () {
      setMemberTheme(el.dataset.member)
    })
  })

  /* ---- 2. 原生轻快滚动 + 顶部滚动进度条 + 平滑锚点 ---- */
  var progressBar = document.getElementById('scroll-progress-bar')
  function updateScrollBar() {
    if (!progressBar) return
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100))
    progressBar.style.width = pct.toFixed(2) + '%'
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

  /* ---- 3. GSAP 入场与视差（带 IntersectionObserver 无依赖降级） ---- */
  var reveals = document.querySelectorAll('.reveal')
  if (window.gsap) {
    window.gsap.from('.hero-title .line-inner', {
      yPercent: 110,
      opacity: 0,
      duration: 0.95,
      stagger: 0.12,
      ease: 'power3.out'
    })
    window.gsap.from('.hero-visual', {
      y: 36,
      opacity: 0,
      duration: 1.05,
      delay: 0.2,
      ease: 'power3.out'
    })
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12 })
    reveals.forEach(function (el) { io.observe(el) })
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in') })
  }

  /* ---- 4. 雨夜与星尘交互 Canvas ---- */
  var atmoCanvas = document.getElementById('atmo-canvas')
  if (atmoCanvas) {
    var actx = atmoCanvas.getContext('2d')
    var aw = 1
    var ah = 1
    var drops = []
    var trail = []
    var pointer = { x: -999, y: -999 }

    function resizeAtmo() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2)
      aw = window.innerWidth
      ah = window.innerHeight
      atmoCanvas.width = Math.round(aw * dpr)
      atmoCanvas.height = Math.round(ah * dpr)
      actx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    for (var i = 0; i < 64; i++) {
      drops.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        len: 10 + Math.random() * 22,
        vy: 140 + Math.random() * 220,
        alpha: 0.08 + Math.random() * 0.2
      })
    }

    window.addEventListener('pointermove', function (e) {
      pointer.x = e.clientX
      pointer.y = e.clientY
      if (Math.random() < 0.55) {
        trail.push({
          x: e.clientX + (Math.random() - 0.5) * 8,
          y: e.clientY + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 24,
          vy: -12 - Math.random() * 20,
          r: 1.4 + Math.random() * 2,
          life: 0.75
        })
      }
    }, { passive: true })

    window.addEventListener('resize', resizeAtmo)
    resizeAtmo()

    var lastAtmo = performance.now()
    function drawAtmo(now) {
      var dt = Math.min(0.05, (now - lastAtmo) / 1000)
      lastAtmo = now
      actx.clearRect(0, 0, aw, ah)

      actx.lineWidth = 1
      for (var j = 0; j < drops.length; j++) {
        var d = drops[j]
        d.y += d.vy * dt
        d.x -= d.vy * 0.14 * dt
        if (d.y > ah + 30) {
          d.y = -30
          d.x = Math.random() * (aw + 200)
        }
        actx.strokeStyle = 'rgba(' + activeRgb + ',' + d.alpha.toFixed(3) + ')'
        actx.beginPath()
        actx.moveTo(d.x, d.y)
        actx.lineTo(d.x - d.len * 0.14, d.y + d.len)
        actx.stroke()
      }

      for (var k = trail.length - 1; k >= 0; k--) {
        var t = trail[k]
        t.x += t.vx * dt
        t.y += t.vy * dt
        t.life -= dt
        if (t.life <= 0) {
          trail.splice(k, 1)
          continue
        }
        actx.fillStyle = 'rgba(' + activeRgb + ',' + (t.life * 0.85).toFixed(3) + ')'
        actx.beginPath()
        actx.arc(t.x, t.y, t.r, 0, Math.PI * 2)
        actx.fill()
      }
      requestAnimationFrame(drawAtmo)
    }
    requestAnimationFrame(drawAtmo)
  }

  /* ---- 5. 3D 全息磁吸卡片倾角与光斑跟随 ---- */
  document.querySelectorAll('.member-card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var rect = card.getBoundingClientRect()
      var px = (e.clientX - rect.left) / rect.width
      var py = (e.clientY - rect.top) / rect.height
      var rx = (0.5 - py) * 12
      var ry = (px - 0.5) * 14
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%')
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%')
      card.style.transform = 'perspective(760px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)'
    })
    card.addEventListener('pointerleave', function () {
      card.style.transform = ''
    })
  })

  /* ---- 6. 磁性吸附按钮 ---- */
  document.querySelectorAll('[data-magnetic]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect()
      var dx = (e.clientX - (r.left + r.width * 0.5)) * 0.22
      var dy = (e.clientY - (r.top + r.height * 0.5)) * 0.22
      el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)'
    })
    el.addEventListener('pointerleave', function () {
      el.style.transform = ''
    })
  })

  /* ---- 7. Web Audio API 实时音频频谱播放器（直连博客本地 MyGO 曲库） ---- */
  var audioEl = new Audio()
  audioEl.crossOrigin = 'anonymous'
  audioEl.preload = 'auto'

  var audioCtx = null
  var analyser = null
  var freqData = null
  var currentTrack = 0
  var isPlaying = false
  var isSeeking = false
  var trackLoadSeq = 0
  var blobUrlCache = {}

  var elPlayBtn = document.getElementById('audio-play-btn')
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
    var m = Math.floor(sec / 60)
    var s = Math.floor(sec % 60)
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s
  }

  function ensureAudioGraph() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {})
      return
    }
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

  /* 通过 Blob URL 加载音频，确保在不支持 HTTP Range 的本地开发服下也能任意拖拽跳转进度 */
  function resolvePlayableUrl(src) {
    if (blobUrlCache[src]) return Promise.resolve(blobUrlCache[src])
    return fetch(src)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status)
        return res.blob()
      })
      .then(function (blob) {
        var url = URL.createObjectURL(blob)
        blobUrlCache[src] = url
        return url
      })
      .catch(function () {
        return src
      })
  }

  function selectTrack(idx, autoPlay) {
    currentTrack = (idx + TRACKS.length) % TRACKS.length
    var t = TRACKS[currentTrack]
    var seq = ++trackLoadSeq
    if (elTrackTitle) elTrackTitle.textContent = t.title
    if (elTrackSub) elTrackSub.textContent = t.sub
    if (elSeek) elSeek.value = '0'
    if (elTimeCur) elTimeCur.textContent = '00:00'
    if (elTimeDur) elTimeDur.textContent = '00:00'
    document.querySelectorAll('.track-item').forEach(function (btn, i) {
      btn.classList.toggle('is-active', i === currentTrack)
    })

    resolvePlayableUrl(t.src).then(function (playableUrl) {
      if (seq !== trackLoadSeq) return
      audioEl.src = playableUrl
      audioEl.load()
      if (autoPlay) {
        ensureAudioGraph()
        audioEl.play().then(function () {
          isPlaying = true
          if (elPlayBtn) elPlayBtn.textContent = '❚❚'
        }).catch(function () {})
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
      if (audioEl.paused) {
        audioEl.play().then(function () {
          isPlaying = true
          elPlayBtn.textContent = '❚❚'
        }).catch(function () {})
      } else {
        audioEl.pause()
        isPlaying = false
        elPlayBtn.textContent = '▶'
      }
    })
  }

  audioEl.addEventListener('loadedmetadata', function () {
    if (elTimeDur) elTimeDur.textContent = fmtTime(audioEl.duration)
  })

  audioEl.addEventListener('timeupdate', function () {
    if (isSeeking) return
    if (elTimeCur) elTimeCur.textContent = fmtTime(audioEl.currentTime)
    if (elTimeDur) elTimeDur.textContent = fmtTime(audioEl.duration)
    if (elSeek && audioEl.duration) {
      elSeek.value = String((audioEl.currentTime / audioEl.duration) * 100)
    }
  })

  audioEl.addEventListener('ended', function () {
    selectTrack(currentTrack + 1, true)
  })

  if (elSeek) {
    function commitSeek() {
      if (isFinite(audioEl.duration) && audioEl.duration > 0) {
        var target = (parseFloat(elSeek.value) / 100) * audioEl.duration
        audioEl.currentTime = Math.max(0, Math.min(audioEl.duration - 0.1, target))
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
    elSeek.addEventListener('change', function () {
      commitSeek()
      isSeeking = false
    })
    elSeek.addEventListener('pointerup', function () {
      commitSeek()
      isSeeking = false
    })
  }

  function drawSpectrum(now) {
    if (specCanvas && sctx) {
      var w = specCanvas.clientWidth || 400
      var h = specCanvas.clientHeight || 112
      var dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (specCanvas.width !== Math.round(w * dpr) || specCanvas.height !== Math.round(h * dpr)) {
        specCanvas.width = Math.round(w * dpr)
        specCanvas.height = Math.round(h * dpr)
      }
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sctx.clearRect(0, 0, w, h)

      var bars = 40
      var gap = 4
      var bw = (w - gap * (bars - 1)) / bars
      if (analyser && isPlaying) analyser.getByteFrequencyData(freqData)

      for (var i = 0; i < bars; i++) {
        var val
        if (analyser && isPlaying && freqData) {
          /* 对数映射人声与乐器核心频段（bin 1..60），让 40 段频谱均衡律动 */
          var ratio = i / (bars - 1)
          var bin = Math.min(freqData.length - 1, Math.floor(1 + Math.pow(ratio, 1.45) * 58))
          var nextBin = Math.min(freqData.length - 1, bin + 1)
          val = ((freqData[bin] + freqData[nextBin]) * 0.5) / 255
        } else {
          val = 0.08 + 0.08 * Math.sin(now * 0.003 + i * 0.35)
        }
        var bh = Math.max(4, val * (h - 8))
        var x = i * (bw + gap)
        var y = h - bh
        sctx.fillStyle = 'rgba(' + activeRgb + ',' + (0.35 + val * 0.65).toFixed(2) + ')'
        sctx.fillRect(x, y, bw, bh)
      }
    }
    requestAnimationFrame(drawSpectrum)
  }
  requestAnimationFrame(drawSpectrum)

  /* ---- 8. Bento 画廊 Lightbox ---- */
  var lightbox = document.getElementById('lightbox')
  var lightboxImg = document.getElementById('lightbox-img')
  document.querySelectorAll('.bento-card img').forEach(function (img) {
    img.parentElement.addEventListener('click', function () {
      if (!lightbox || !lightboxImg) return
      lightboxImg.src = img.src
      lightboxImg.alt = img.alt
      lightbox.hidden = false
    })
  })
  if (lightbox) {
    lightbox.addEventListener('click', function () { lightbox.hidden = true })
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox) lightbox.hidden = true
  })

  setMemberTheme('tomori')
})()
