import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const has = (path) => existsSync(resolve(root, path))

const pages = [
  'public/index.html',
  'public/moments/index.html',
  'public/links/index.html',
  'public/album/index.html'
]

test('关键页面已生成', () => {
  for (const page of pages) {
    assert.ok(has(page), `${page} 不存在，先运行 npx hexo generate`)
  }
})

test('首页注入了核心脚本，但不再加载页级资源', () => {
  const html = read('public/index.html')
  for (const asset of ['/js/scroll-expand.js', '/js/swup-init.js']) {
    assert.ok(html.includes(asset), `首页缺少 ${asset}`)
  }
  for (const heavy of ['/widgets/widgets.js', '/js/play.js', '/js/moments.js', '/js/links.js', 'twikoo']) {
    assert.ok(!html.includes(heavy), `首页不该再加载 ${heavy}`)
  }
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
  assert.ok(html.includes('/widgets/widgets.js'), '相册页缺少 widgets.js')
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

test('swup 重挂载清单覆盖自定义页面脚本', () => {
  const source = read('source/js/swup-init.js')
  for (const hook of ['__linksInit', '__momentsInit', '__mottoInit']) {
    assert.ok(source.includes(hook), `swup-init.js 缺少 ${hook}`)
  }
})

test('第一方脚本语法可解析', () => {
  const dir = resolve(root, 'source/js')
  const files = readdirSync(dir)
    .filter((name) => name.endsWith('.js'))
    .filter((name) => !['swup.umd.js', 'minisearch.umd.js'].includes(name))

  assert.ok(files.length >= 10, '第一方脚本数量异常')
  for (const name of files) {
    const file = resolve(dir, name)
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' })
  }
})

test('爱音站是独立静态页，没有被套上博客外壳', () => {
  const html = read('public/anon/index.html')
  assert.ok(html.includes('src="img/img-01-dc7a61a91940.jpg"'), '爱音站图片应走相对路径 img/')
  assert.ok(!html.includes('body-wrap'), '爱音站被 Hexo 当成页面渲染了，检查 _config.yml 的 skip_render')
})
