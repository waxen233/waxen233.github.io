/* 关于页技术栈：高度过渡的折叠面板
   原生 details 没有过渡动画，这里自己做：点开时把 height 从 0 量到 scrollHeight，
   动画结束再把 height 设回 auto，这样里面的内容换行也不会被固定高度裁掉。 */
(function () {
  function init() {
    var groups = document.querySelectorAll('.about-tech .tech-group')
    if (!groups.length) return

    for (var i = 0; i < groups.length; i++) {
      (function (group) {
        if (group.dataset.bound === '1') return
        group.dataset.bound = '1'

        var head = group.querySelector('.tech-head')
        var body = group.querySelector('.tech-body')
        if (!head || !body) return

        var open = group.classList.contains('is-open')
        body.style.height = open ? 'auto' : '0px'
        head.setAttribute('aria-expanded', open ? 'true' : 'false')

        // 首屏展开的那几组，卡片依次淡入
        if (open) stagger(group, true)

        head.addEventListener('click', function () {
          var isOpen = group.classList.contains('is-open')
          if (isOpen) close(group, body, head)
          else openGroup(group, body, head)
        })
      })(groups[i])
    }
  }

  function stagger(group, immediate) {
    var cards = group.querySelectorAll('.tech-card')
    for (var j = 0; j < cards.length; j++) {
      var card = cards[j]
      card.style.transitionDelay = immediate ? '0ms' : (j * 35) + 'ms'
    }
  }

  function openGroup(group, body, head) {
    group.classList.add('is-open')
    head.setAttribute('aria-expanded', 'true')
    var h = body.scrollHeight
    body.style.height = h + 'px'
    stagger(group, false)
    setTimeout(function () {
      if (group.classList.contains('is-open')) body.style.height = 'auto'
    }, 340)
  }

  function close(group, body, head) {
    group.classList.remove('is-open')
    head.setAttribute('aria-expanded', 'false')
    var h = body.scrollHeight
    body.style.height = h + 'px'
    // 强制回流，保证从当前高度开始收
    void body.offsetHeight
    body.style.height = '0px'
  }

  window.__aboutTechInit = init
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
