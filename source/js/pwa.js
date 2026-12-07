/* 注册 Service Worker（离线缓存），并把 PWA manifest 挂到 head */
(function () {
  var manifest = '/manifest.webmanifest'
  if (!document.querySelector('link[rel="manifest"]')) {
    var link = document.createElement('link')
    link.rel = 'manifest'
    link.href = manifest
    document.head.appendChild(link)
  }
  if (!('serviceWorker' in navigator)) return
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return

  function register() {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {})
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register)
})()
