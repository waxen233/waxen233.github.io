/* 右栏小卡：此刻（问候 + 天气）与拾句（hitokoto） */
(function () {
  'use strict'

  var WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast?latitude=25.2724&longitude=110.3351' +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m' +
    '&timezone=Asia%2FShanghai'
  var QUOTE_URL = 'https://v1.hitokoto.cn/?c=d&c=i&c=k&encode=json'
  var WEATHER_CACHE_KEY = 'aw-weather-cache-v1'
  var WEATHER_CACHE_TTL = 45 * 60 * 1000
  var FETCH_TIMEOUT = 6000

  var CODE_CN = {
    0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇',
    51: '毛毛雨', 53: '毛毛雨', 55: '浓毛毛雨', 56: '冻毛毛雨', 57: '冻毛毛雨',
    61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '强冻雨',
    71: '小雪', 73: '中雪', 75: '大雪', 77: '米雪',
    80: '阵雨', 81: '强阵雨', 82: '暴雨', 85: '阵雪', 86: '强阵雪',
    95: '雷阵雨', 96: '雷阵雨伴冰雹', 99: '强雷暴'
  }
  var CHEER = [
    '继续加油！', '今天也慢慢来。', '别急，一点一点。', '喝口水再继续。',
    '把难的先放一放。', '记得站起来动一动。', '今天想做的事，做一件就够。', '休息也是正事。'
  ]
  var FALLBACK = [
    ['走得慢没关系，别停下来。', '自勉', ''],
    ['学而不思则罔，思而不学则殆。', '论语 为政', '孔子'],
    ['路漫漫其修远兮，吾将上下而求索。', '离骚', '屈原'],
    ['纸上得来终觉浅，绝知此事要躬行。', '冬夜读书示子聿', '陆游'],
    ['山重水复疑无路，柳暗花明又一村。', '游山西村', '陆游']
  ]

  var clockTimer = null

  function pad(n) { return n < 10 ? '0' + n : String(n) }

  function greet(h) {
    if (h < 5 || h >= 23) return '夜深了'
    if (h < 9) return '早上好'
    if (h < 12) return '上午好'
    if (h < 14) return '中午好'
    if (h < 18) return '下午好'
    return '晚上好'
  }

  function el(tag, cls, text) {
    var d = document.createElement(tag)
    if (cls) d.className = cls
    if (text != null) d.textContent = text
    return d
  }

  function fetchJSON(url, timeoutMs) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null
    var id = setTimeout(function () { if (ctrl) ctrl.abort() }, timeoutMs || FETCH_TIMEOUT)
    return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .finally(function () { clearTimeout(id) })
  }

  function readWeatherCache() {
    try {
      var raw = localStorage.getItem(WEATHER_CACHE_KEY)
      if (!raw) return null
      var cached = JSON.parse(raw)
      if (!cached || Date.now() - cached.at > WEATHER_CACHE_TTL) return null
      return cached
    } catch (e) {
      return null
    }
  }

  function writeWeatherCache(data) {
    try { localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data)) } catch (e) {}
  }

  function paintClock(card) {
    var d = new Date()
    var hi = card.querySelector('.aw-hi')
    var sub = card.querySelector('.aw-sub')
    var hm = card.querySelector('.aw-time b')
    var wd = card.querySelector('.aw-time span')
    if (hi) hi.textContent = greet(d.getHours())
    if (sub) sub.textContent = CHEER[d.getDate() % CHEER.length]
    if (hm) hm.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes())
    if (wd) wd.textContent = ' 周' + '日一二三四五六'[d.getDay()] + ' ' + pad(d.getMonth() + 1) + '/' + pad(d.getDate())
  }

  function buildNow() {
    var card = el('section', 'card-widget aw-card')
    card.id = 'aw-now'
    var head = el('div', 'item-headline')
    head.appendChild(el('i', 'fas fa-cloud-sun'))
    head.appendChild(el('span', null, '此刻'))
    card.appendChild(head)

    var row = el('div', 'aw-now')
    var left = el('div', 'aw-greet')
    left.appendChild(el('div', 'aw-hi', ''))
    left.appendChild(el('div', 'aw-sub', ''))
    var t = el('div', 'aw-time')
    t.appendChild(el('b', null, ''))
    t.appendChild(el('span', null, ''))
    left.appendChild(t)

    var right = el('div', 'aw-weather')
    right.appendChild(el('div', 'aw-temp', '--°'))
    right.appendChild(el('div', 'aw-desc', '桂林 / 读取中'))
    row.appendChild(left)
    row.appendChild(right)
    card.appendChild(row)

    paintClock(card)
    if (clockTimer) clearInterval(clockTimer)
    clockTimer = setInterval(function () {
      if (!card.isConnected) {
        clearInterval(clockTimer)
        clockTimer = null
        return
      }
      paintClock(card)
    }, 30000)

    return card
  }

  function applyWeather(card, data) {
    var temp = card.querySelector('.aw-temp')
    var desc = card.querySelector('.aw-desc')
    if (!temp || !desc) return
    temp.textContent = Math.round(data.temp) + '°'
    desc.textContent = '桂林 / ' + (CODE_CN[data.code] || '未知') + ' / 湿度 ' + Math.round(data.humidity) + '%'
  }

  function fillWeather(card) {
    var cached = readWeatherCache()
    if (cached) applyWeather(card, cached)

    function load(retriesLeft) {
      return fetchJSON(WEATHER_URL, FETCH_TIMEOUT).catch(function (err) {
        if (retriesLeft > 0) {
          return new Promise(function (resolve) { setTimeout(resolve, 900) }).then(function () {
            return load(retriesLeft - 1)
          })
        }
        throw err
      })
    }

    load(1)
      .then(function (j) {
        var c = (j && j.current) || {}
        if (typeof c.temperature_2m !== 'number' || typeof c.relative_humidity_2m !== 'number') {
          throw new Error('bad weather payload')
        }
        var data = {
          temp: c.temperature_2m,
          code: c.weather_code,
          humidity: c.relative_humidity_2m,
          at: Date.now()
        }
        writeWeatherCache(data)
        applyWeather(card, data)
      })
      .catch(function () {
        if (!cached) {
          var desc = card.querySelector('.aw-desc')
          if (desc) desc.textContent = '桂林 / 天气读取失败'
        }
      })
  }

  function buildQuote() {
    var card = el('section', 'card-widget aw-card')
    card.id = 'aw-quote'
    var head = el('div', 'item-headline')
    head.appendChild(el('i', 'fas fa-quote-left'))
    head.appendChild(el('span', null, '拾句'))
    var btn = el('button', 'aw-refresh', '换一句')
    btn.type = 'button'
    btn.setAttribute('aria-label', '换一句')
    head.appendChild(btn)
    card.appendChild(head)

    var body = el('blockquote', 'aw-sentence', '……')
    var from = el('div', 'aw-from', '')
    card.appendChild(body)
    card.appendChild(from)

    function render(text, origin, who) {
      body.textContent = text
      from.textContent = (origin ? '—— ' + origin : '') + (who ? ' / ' + who : '')
    }

    var pool = []
    function fetchOne() {
      return fetchJSON(QUOTE_URL, FETCH_TIMEOUT)
        .then(function (j) {
          if (j && j.hitokoto) pool.push([j.hitokoto, j.from, j.from_who])
        })
        .catch(function () {})
    }

    function takeOne() {
      if (pool.length) return pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      return FALLBACK[Math.floor(Math.random() * FALLBACK.length)]
    }

    function next() {
      var item = takeOne()
      render(item[0], item[1], item[2])
      if (pool.length < 2) fetchOne()
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault()
      next()
    })

    fetchOne().then(function () { if (body.textContent === '……') next() })
    fetchOne()
    return card
  }

  function init() {
    var aside = document.getElementById('aside-content')
    if (!aside || aside.querySelector('#aw-now')) return
    var host = aside.querySelector('.sticky_layout') || aside
    var now = buildNow()
    var quote = buildQuote()
    host.appendChild(now)
    host.appendChild(quote)
    fillWeather(now)
  }

  window.__awInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
