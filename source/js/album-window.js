/* 相册、小游戏与彩蛋站均为独立全屏页：不要让 swup 当成局部换页 */
(function () {
  'use strict'
  function mark() {
    document.querySelectorAll('a[href*="/album/"], a[href*="/play/"], a[href*="/2048/"], a[href*="/mygo/"]').forEach(function (a) {
      a.setAttribute('data-no-swup', '')
      a.target = '_self'
    })
  }
  window.__albumLinksInit = mark
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark)
  else mark()
})()
