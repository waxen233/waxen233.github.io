/* 相册是独立页：不要让 swup 当成局部换页 */
(function () {
  function mark() {
    var links = document.querySelectorAll('a[href*="/album/"]')
    for (var i = 0; i < links.length; i++) {
      links[i].setAttribute('data-no-swup', '')
      links[i].target = '_self'
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark)
  else mark()
  window.addEventListener('swup:page:view', mark)
})()
