import test from 'node:test'
import assert from 'node:assert/strict'
import {
  absoluteUrl,
  absolutizeHtml,
  formatDate,
  frontMatter,
  htmlToMarkdown,
  isPublished,
  normalizeLink,
  safeFileBase,
  stripHtml
} from '../tools/halo-sync.mjs'
import { artistKey, matchSongs, normalize } from '../tools/halo-ncm-sync.mjs'

const BASE = 'https://halo.waxen233.top'

test('absoluteUrl 补全相对路径并保留绝对地址与锚点', () => {
  assert.equal(absoluteUrl('/upload/a.png', BASE), 'https://halo.waxen233.top/upload/a.png')
  assert.equal(absoluteUrl('https://example.com/x', BASE), 'https://example.com/x')
  assert.equal(absoluteUrl('#sec-1', BASE), '#sec-1')
  assert.equal(absoluteUrl('', BASE), '')
})

test('absolutizeHtml 移除 script 标签并补全相对 src/href', () => {
  const input = '<p>Hi</p><script>alert(1)</script><img src="/upload/p.jpg"><a href="/a">link</a>'
  const out = absolutizeHtml(input, BASE)
  assert.ok(!out.includes('<script>'))
  assert.ok(out.includes('src="https://halo.waxen233.top/upload/p.jpg"'))
  assert.ok(out.includes('href="https://halo.waxen233.top/a"'))
})

test('htmlToMarkdown 正确转换标题、列表、表格、嵌套反引号代码块与图片', () => {
  const html = [
    '<h2>标题</h2>',
    '<p>一段 <strong>加粗</strong> 与 <code>a`b</code></p>',
    '<ul><li>第一项</li><li>第二项</li></ul>',
    '<pre><code class="language-js">const s = ```nested```\n</code></pre>',
    '<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1|2</td><td>3</td></tr></tbody></table>',
    '<img src="/upload/pic.png" alt="图[1]" title="说&quot;明&quot;">'
  ].join('')

  const md = htmlToMarkdown(html, BASE)
  assert.ok(md.includes('## 标题'))
  assert.ok(md.includes('**加粗**'))
  assert.ok(md.includes('``a`b``'))
  assert.ok(md.includes('- 第一项\n- 第二项'))
  assert.ok(md.includes('````js\nconst s = ```nested```\n````'))
  assert.ok(md.includes('| 1\\|2 | 3 |'))
  assert.ok(md.includes('![图1](https://halo.waxen233.top/upload/pic.png'))
})

test('normalizeLink 过滤无地址项并解析优先级', () => {
  assert.equal(normalizeLink({ spec: {} }, BASE), null)
  const link = normalizeLink(
    {
      metadata: { name: 'l1' },
      spec: { displayName: '站A', url: 'https://a.test', logo: '/img/a.png', priority: '5', groupName: '友链' }
    },
    BASE
  )
  assert.equal(link.name, '站A')
  assert.equal(link.logo, 'https://halo.waxen233.top/img/a.png')
  assert.equal(link.priority, 5)
})

test('isPublished 严格过滤草稿、已删与私密文章', () => {
  assert.equal(isPublished({ spec: { publish: true, deleted: false, visible: 'PUBLIC' }, status: { phase: 'PUBLISHED' } }), true)
  assert.equal(isPublished({ spec: { publish: false }, status: { phase: 'PUBLISHED' } }), false)
  assert.equal(isPublished({ spec: { publish: true, deleted: true } }), false)
  assert.equal(isPublished({ spec: { publish: true, visible: 'PRIVATE' } }), false)
  assert.equal(isPublished({ spec: { publish: true }, status: { phase: 'DRAFT' } }), false)
})

test('formatDate / safeFileBase / stripHtml / frontMatter 输出稳定', () => {
  assert.equal(formatDate('2026-12-12T00:00:00Z'), '2026-12-12 08:00:00')
  assert.equal(formatDate('not-a-date'), '')
  assert.equal(safeFileBase('../a:b/c?', 'fallback'), '-a-b-c-')
  assert.equal(stripHtml('<p>Hello <b>World</b></p>'), 'Hello World')

  const fm = frontMatter(
    {
      metadata: { name: 'post-1' },
      spec: { title: '测试标题', slug: 'test-slug', publishTime: '2026-12-12T00:00:00Z', cover: '/upload/c.jpg' },
      status: { permalink: '/archives/test-slug', excerpt: '<p>摘要</p>' },
      categories: [{ spec: { displayName: '学习' } }],
      tags: [{ spec: { displayName: 'Hexo' } }]
    },
    BASE
  )
  assert.ok(fm.includes('title: "测试标题"'))
  assert.ok(fm.includes('date: 2026-12-12 08:00:00'))
  assert.ok(fm.includes('cover: "https://halo.waxen233.top/upload/c.jpg"'))
  assert.ok(fm.includes('permalink: "/archives/test-slug/"'))
})

test('halo-ncm-sync 标题归一化与歌单匹配逻辑', () => {
  assert.equal(normalize('オレンジ (TV Size)'), 'オレンジ')
  assert.deepEqual(artistKey('MyGO!!!!! / Official'), ['mygo'])

  const library = [
    { name: 'オレンジ', artist: '7!!', url: '/music/orange.mp3' },
    { name: '勾指起誓', artist: '洛天依', url: '/music/oath.mp3' }
  ]
  const songs = [
    { id: 101, name: 'オレンジ (Live)', ar: [{ name: '7!!' }], al: { picUrl: 'https://p/1.jpg' } },
    { id: 102, name: '未下载曲目', ar: [{ name: '某人' }], al: {} }
  ]
  const { matched, missing } = matchSongs(songs, library)
  assert.equal(matched.length, 1)
  assert.equal(matched[0].haloId, '101')
  assert.equal(matched[0].url, '/music/orange.mp3')
  assert.equal(missing.length, 1)
  assert.equal(missing[0].name, '未下载曲目')
})
