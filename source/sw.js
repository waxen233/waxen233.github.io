/* 站点的离线层：
   1. 页面(HTML)走网络优先，网络不行时用上次存下的副本
   2. 静态资源(css/js/字体/图片)走缓存优先，后台更新
   视频、音乐、widgets、动态 JSON 快照不进缓存；第三方请求一律不拦。 */
const VERSION = 'v2'
const HTML_CACHE = 'html-' + VERSION
const ASSET_CACHE = 'asset-' + VERSION
const MAX_ASSETS = 120

const SKIP = [/\/video\//, /\/music\//, /\/widgets\//, /\/data\.json$/]

self.addEventListener('install', function () {
  self.skipWaiting()
})

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== HTML_CACHE && k !== ASSET_CACHE) return caches.delete(k)
        })
      )
    }).then(function () { return self.clients.claim() })
  )
})

function shouldSkip(url) {
  for (var i = 0; i < SKIP.length; i++) if (SKIP[i].test(url.pathname)) return true
  return false
}

self.addEventListener('fetch', function (e) {
  var req = e.request
  if (req.method !== 'GET') return

  var url = new URL(req.url)
  if (url.origin !== location.origin) return
  if (shouldSkip(url)) return

  var isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') > -1

  if (isDoc) {
    e.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone()
            caches.open(HTML_CACHE).then(function (c) { c.put(req, copy) })
          }
          return res
        })
        .catch(function () {
          return caches.match(req).then(function (hit) {
            return hit || caches.match('/offline/') || caches.match('/')
          })
        })
    )
    return
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone()
          caches.open(ASSET_CACHE).then(function (c) {
            c.put(req, copy)
            c.keys().then(function (keys) {
              if (keys.length > MAX_ASSETS) c.delete(keys[0])
            })
          })
        }
        return res
      }).catch(function () { return hit })
      return hit || net
    })
  )
})
