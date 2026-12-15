/* 相册是独立页：不要让 swup 当成局部换页 */
(function () {
  'use strict'
  function mark() {
    document.querySelectorAll('a[href*="/album/"]').forEach(function (a) {
      a.setAttribute('data-no-swup', '')
      a.target = '_self'
    })
  }
  window.__albumLinksInit = mark
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark)
  else mark()
})()
