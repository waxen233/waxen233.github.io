/* 作者卡：把「文章 / 标签 / 分类」统计换成一句会打字的话。
   只在侧栏作者卡里跑，不碰首屏。 */
(function () {
  'use strict'

  var LINES = ['最短的捷径就是绕远路', '绕远路才是最短的捷径']
  var TYPE = 95
  var DEL = 42
  var HOLD = 2300
  var GAP = 420
  var timer = null

  function stop() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  function boot() {
    var card = document.querySelector('#aside-content .card-info')
    if (!card) {
      stop()
      return
    }

    var desc = card.querySelector('.author-info-description')
    if (!desc) {
      desc = document.createElement('div')
      desc.className = 'author-info-description'
      var name = card.querySelector('.author-info-name')
      if (name && name.parentNode) name.parentNode.insertBefore(desc, name.nextSibling)
      else card.appendChild(desc)
    }

    if (desc.dataset.mottoReady === '1') return

    stop()
    var stats = card.querySelector('.site-data')
    if (stats) card.classList.add('motto-on')

    desc.dataset.mottoReady = '1'
    desc.classList.add('motto-desc')
    desc.innerHTML = '<span class="motto-text"></span><span class="motto-cursor" aria-hidden="true"></span>'

    var text = desc.querySelector('.motto-text')
    var cursor = desc.querySelector('.motto-cursor')
    if (!text || !cursor) return

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      text.textContent = LINES[0]
      cursor.style.display = 'none'
      return
    }

    var index = 0
    var char = 0
    var deleting = false

    function tick() {
      if (!desc.isConnected) {
        stop()
        return
      }
      var line = LINES[index]
      if (!deleting) {
        char++
        text.textContent = line.slice(0, char)
        if (char >= line.length) {
          deleting = true
          timer = setTimeout(tick, HOLD)
        } else {
          timer = setTimeout(tick, TYPE)
        }
      } else {
        char--
        text.textContent = line.slice(0, Math.max(0, char))
        if (char <= 0) {
          deleting = false
          index = (index + 1) % LINES.length
          timer = setTimeout(tick, GAP)
        } else {
          timer = setTimeout(tick, DEL)
        }
      }
    }

    timer = setTimeout(tick, 600)
  }

  window.__mottoInit = boot
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})()
