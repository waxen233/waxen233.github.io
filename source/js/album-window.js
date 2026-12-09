/* 相册是独立沉浸页：从导航点开时另开一个窗口 */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="/album/"]') : null
    if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    var w = window.open(a.href, '_blank', 'noopener')
    if (!w) location.href = a.href
  }, true)
})()
