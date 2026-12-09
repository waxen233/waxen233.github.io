/* 相册是独立页：导航里的相册链接固定在新窗口打开 */
(function () {
  function mark() {
    var links = document.querySelectorAll('a[href*="/album/"]')
    for (var i = 0; i < links.length; i++) {
      links[i].target = '_blank'
      links[i].rel = 'noopener'
      links[i].setAttribute('data-no-swup', '')
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark)
  else mark()
  window.addEventListener('swup:page:view', mark)
})()
