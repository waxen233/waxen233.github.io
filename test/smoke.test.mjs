import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncTargets } from '../tools/sync-asset-versions.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(resolve(root, p), 'utf8')
const has = (p) => existsSync(resolve(root, p))

const pages = [
  'public/index.html',
  'public/moments/index.html',
  'public/links/index.html',
  'public/album/index.html',
  'public/play/index.html',
  'public/play-legacy/index.html',
  'public/2048/index.html',
  'public/search/index.html',
  'public/about/index.html',
  'public/archives/index.html',
  'public/message/index.html',
  'public/wishes/index.html',
  'public/anon/index.html',
  'public/mygo/index.html'
]

test('关键页面全部已生成', () => {
  for (const page of pages) {
    assert.ok(has(page), `${page} 不存在，先运行 npx hexo generate`)
  }
})

test('已删除的知识库页面不再生成', () => {
  assert.ok(!has('public/docs/index.html'), '知识库已删除，不应再生成 public/docs/index.html')
})

test('首页注入了核心脚本且引用的本地静态资源全部存在', () => {
  const html = read('public/index.html')
  for (const asset of [
    '/css/scroll-expand.css',
    '/js/scroll-expand.js',
    '/js/swup-init.js',
    '/js/stats-watchdog.js',
    '/js/search.js',
    '/widgets/widgets.js'
  ]) {
    assert.ok(html.includes(asset), `首页缺少 ${asset}`)
  }

  const localRefs = [...html.matchAll(/(?:href|src)="(\/(?:css|js|widgets)\/[^"?#]+)/g)].map((m) => m[1])
  assert.ok(localRefs.length >= 15, '首页本地资源引用数量异常')
  for (const ref of new Set(localRefs)) {
    const outPath = `public/${ref.replace(/^\/+/, '')}`
    assert.ok(has(outPath), `首页引用了不存在的构建产物: ${ref}`)
  }
})

test('所有静态资源 ?v= 哈希与文件内容一致（无缓存版本遗漏）', () => {
  const { changes, missing } = syncTargets({ root, checkOnly: true })
  assert.deepEqual(missing, [], `存在丢失的静态资源引用: ${JSON.stringify(missing)}`)
  assert.deepEqual(
    changes,
    [],
    `静态资源 ?v= 过期，请运行 npm run assets:sync: ${JSON.stringify(changes)}`
  )
})

test('瞬间页有挂载点和数据脚本', () => {
  const html = read('public/moments/index.html')
  assert.ok(html.includes('id="moments-app"'), '瞬间页缺少 #moments-app')
  assert.ok(html.includes('/js/moments.js'), '瞬间页缺少 moments.js')
})

test('友链页有挂载点、样式和申请脚本', () => {
  const html = read('public/links/index.html')
  for (const marker of ['id="links-app"', '/js/links.js', '/css/links.css']) {
    assert.ok(html.includes(marker), `友链页缺少 ${marker}`)
  }
})

test('相册页是独立挂载的 React 页面', () => {
  const html = read('public/album/index.html')
  assert.ok(html.includes('data-widget="album"'), '相册页缺少 data-widget="album"')
  assert.ok(html.includes('/widgets/widgets.js'), '相册页缺少 widgets.js')
  assert.ok(!html.includes('body-wrap'), '相册页不应被套上主题外壳')
})

test('星音回廊入口已解耦至独立子域名，/play/ 提供轻量跳转兜底且保留旧版备份', () => {
  const html = read('public/play/index.html')
  assert.ok(!html.includes('body-wrap'), '/play/ 跳转页不应被套上主题外壳')
  assert.ok(html.includes('https://starcorridor.waxen233.top/'), '/play/ 跳转页应指向独立子域名')
  assert.ok(!has('public/play/assets/sprites/heroes_sheet.png'), '博客内不应再残留重体积游戏图集')

  const portalJs = read('public/js/star-corridor-portal.js')
  assert.ok(portalJs.includes('https://starcorridor.waxen233.top/'), '过场跳转脚本应指向独立子域名')

  const legacyHtml = read('public/play-legacy/index.html')
  assert.ok(!legacyHtml.includes('body-wrap'), '旧版备份小游戏页不应被套上主题外壳')
  assert.ok(legacyHtml.includes('id="game-canvas"'), '旧版备份小游戏页缺少 Canvas 挂载点')
})

test('小游戏导航指向新版 2048 页面，独立资源已生成且不影响星音回廊入口', () => {
  const home = read('public/index.html')
  assert.ok(home.includes('href="/2048/"'), '导航栏缺少小游戏入口 /2048/')
  assert.ok(home.includes('<span> 小游戏</span>'), '导航栏缺少小游戏文案')
  assert.ok(home.includes('href="/play/"'), '导航栏不应移除星音回廊入口')

  const html = read('public/2048/index.html')
  for (const marker of [
    'id="play-2048"',
    'id="p-board"',
    'id="p-score"',
    '/css/minigame-2048.css',
    '/js/minigame-2048.js'
  ]) {
    assert.ok(html.includes(marker), `2048 页缺少 ${marker}`)
  }
  assert.ok(has('public/css/minigame-2048.css'), '新版 2048 样式未生成')
  assert.ok(has('public/js/minigame-2048.js'), '新版 2048 脚本未生成')
  assert.ok(has('public/img/play/unlock/2048.jpg'), '2048 解锁回忆图缺失')
})

test('2048 通关后解锁的彩蛋入口指向 MyGO 站而不是旧爱音站', () => {
  const js = read('public/js/minigame-2048.js')
  assert.ok(js.includes("link: '/mygo/'"), '2048 顶格解锁链接应指向 /mygo/')
  assert.ok(!js.includes("link: '/anon/'"), '2048 不应再解锁旧 /anon/ 链接')
  const html = read('public/2048/index.html')
  assert.ok(html.includes('id="p-toast-link"'), '2048 缺少解锁 toast 链接')
  assert.ok(html.includes('id="p-modal-link"'), '2048 缺少解锁回忆弹窗链接')
  assert.equal((html.match(/href="\/mygo\/"/g) || []).length >= 2, true, '两个彩蛋入口都应指向 /mygo/')
  assert.ok(!html.includes('href="/anon/"'), '2048 页不应残留旧 /anon/ 链接')
  assert.ok(html.includes('前往 MyGO!!!!! 彩蛋站'), '彩蛋入口文案应更新为 MyGO')
})

test('搜索索引已生成且结构有效', () => {
  assert.ok(has('public/search/index.json'), '缺少 public/search/index.json')
  const items = JSON.parse(read('public/search/index.json'))
  assert.ok(Array.isArray(items) && items.length > 0, '搜索索引应为非空数组')
  for (const item of items) {
    assert.equal(typeof item.id, 'string')
    assert.equal(typeof item.title, 'string')
    assert.equal(typeof item.url, 'string')
    assert.equal(typeof item.text, 'string')
  }
})

test('瞬间数据是数组，字段可用于渲染', () => {
  const data = JSON.parse(read('public/moments/data.json'))
  assert.ok(Array.isArray(data.items), 'moments.items 应为数组')
  for (const item of data.items) {
    assert.equal(typeof item.id, 'string')
    assert.equal(typeof item.time, 'string')
    assert.equal(typeof item.html, 'string')
  }
})

test('友链数据是分组数组，链接字段完整', () => {
  const data = JSON.parse(read('public/links/data.json'))
  assert.ok(Array.isArray(data.groups), 'links.groups 应为数组')
  for (const group of data.groups) {
    assert.equal(typeof group.displayName, 'string')
    assert.ok(Array.isArray(group.links), `${group.displayName} 的 links 应为数组`)
    for (const link of group.links) {
      assert.equal(typeof link.name, 'string')
      assert.equal(typeof link.url, 'string')
    }
  }
})

test('swup 重挂载清单覆盖全部自定义页面脚本', () => {
  const source = read('source/js/swup-init.js')
  for (const hook of [
    '__seReinit',
    '__seDestroy',
    '__smInit',
    '__ctInit',
    '__aboutTechInit',
    '__awInit',
    '__mottoInit',
    '__momentsInit',
    '__linksInit',
    '__searchInit',
    '__albumLinksInit',
    '__nmInit',
    '__ndInit',
    '__statsWatchdogArm'
  ]) {
    assert.ok(source.includes(hook), `swup-init.js 缺少 ${hook}`)
  }
})

test('第一方 JS 与工具脚本语法全部可解析', () => {
  const jsDir = resolve(root, 'source/js')
  const jsFiles = readdirSync(jsDir)
    .filter((name) => name.endsWith('.js'))
    .filter((name) => !['swup.umd.js', 'swup-preload.umd.js', 'minisearch.umd.js'].includes(name))
    .map((name) => resolve(jsDir, name))

  const scriptFiles = readdirSync(resolve(root, 'scripts'))
    .filter((name) => name.endsWith('.js'))
    .map((name) => resolve(root, 'scripts', name))

  const toolFiles = readdirSync(resolve(root, 'tools'))
    .filter((name) => name.endsWith('.mjs'))
    .map((name) => resolve(root, 'tools', name))

  const all = [...jsFiles, ...scriptFiles, ...toolFiles, resolve(root, 'source/sw.js')]
  assert.ok(all.length >= 15, '第一方脚本数量异常')
  for (const file of all) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
  }
})

test('爱音站是独立静态页，没有被套上博客外壳', () => {
  const html = read('public/anon/index.html')
  assert.ok(html.includes('src="img/img-01-dc7a61a91940.jpg"'), '爱音站图片应走相对路径 img/')
  assert.ok(!html.includes('body-wrap'), '爱音站被 Hexo 当成页面渲染了，检查 _config.yml 的 skip_render')
})

test('MyGO 彩蛋站是独立静态页，包含官方图源、频谱与动效脚本', () => {
  const html = read('public/mygo/index.html')
  assert.ok(!html.includes('body-wrap'), 'MyGO 站被 Hexo 当成页面渲染了，检查 _config.yml 的 skip_render')
  for (const marker of ['assets/mygo.css', 'assets/mygo.js', 'img/kv-main.jpg', 'img/char-tomori.webp', 'id="spectrum-canvas"']) {
    assert.ok(html.includes(marker), `MyGO 站缺少 ${marker}`)
  }
})

test('文章页 Twikoo 备用源已对齐到 2.0.20', () => {
  const postHtml = read('public/2026/12/12/静态站的后台是怎么接进来的/index.html')
  assert.ok(postHtml.includes('twikoo/2.0.20'), '文章页 Twikoo 脚本版本应为 2.0.20')
  assert.ok(!postHtml.includes('twikoo@2.0.17'), '文章页仍残留旧版 twikoo@2.0.17 备用源')
})
