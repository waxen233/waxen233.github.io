/* 构建期生成站内搜索索引：public/search/index.json
   只索引文章（posts），标题、正文纯文本、标签、分类、URL。 */
const fs = require('fs')
const path = require('path')

function strip(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

hexo.extend.filter.register('after_generate', function () {
  const posts = hexo.locals.get('posts').toArray()
  const items = posts.map(function (post) {
    const tags = (post.tags ? post.tags.toArray() : []).map(function (t) { return t.name })
    const cats = (post.categories ? post.categories.toArray() : []).map(function (c) { return c.name })
    return {
      id: post._id,
      title: post.title || '(无标题)',
      url: '/' + post.path.replace(/index\.html$/, ''),
      date: post.date && post.date.format ? post.date.format('YYYY-MM-DD') : '',
      tags: tags,
      categories: cats,
      text: strip(post.content).slice(0, 6000)
    }
  })

  const outDir = path.join(hexo.public_dir, 'search')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(items), 'utf8')
  hexo.log.info('search index: %d posts', items.length)
})
