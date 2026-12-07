---
title: swup 是什么，以及我的博客为它改了多少东西
date: 2026-12-07 20:12:00
categories:
  - 折腾
tags:
  - swup
  - Hexo
  - 前端
---

我博客换页现在不刷新了。

点「归档」，地址栏变了，内容换了，背景那张夜色湖景一动不动，左下角的播放器一秒没断。做完这件事的东西是一个二十多 KB 的库，叫 [swup](https://swup.js.org/)。

## swup 到底在做什么

普通网站换页是这样的：点链接，浏览器丢掉当前文档，重新请求 HTML，重新解析，重新执行所有 script，白屏一下，新页面出现。这一圈走完，JS 里的变量、播放器的进度、滚动位置全部归零。

swup 从第二步开始接手。它拦下链接点击，自己在后台用 fetch 把下一页的 HTML 拿回来，然后只替换页面里那几个「内容容器」，其余的 DOM 原封不动。替换完，它把新地址推进浏览器历史，后退按钮照样能用。

官方文档的说法是：给服务端渲染的网站加页面过渡，不引入单页应用的复杂度。这类换页原理在 [How it works](https://swup.js.org/getting-started/how-it-works/) 里写得很清楚。

关键是「只换容器」。默认容器是 `#swup`，也可以配多个。我们站的内容区是 `#body-wrap`：

```js
new Swup({ containers: ['#body-wrap'], animationSelector: '#body-wrap' })
```

容器之外的 DOM 不会被碰。这既是它快的原因，也是后面所有麻烦的来源。

## 换页时它按什么顺序干活

swup 4 把这件事拆成两层：visit 是一次访问的生命周期，hooks 是能挂代码的时机。

点一下链接，大致走这几步：

```
link:click → visit:start → 抓取 → page:load → content:replace → page:view → visit:end
```

4.0 之前这套机制叫 events，名字是 `pageView`、`contentReplaced`；4.0 改成命名空间风格的 hooks，`pageView` 变成 `page:view`。把旧代码贴进新版本会静默失效，这是升级时最容易踩的一脚。

它还会等动画。CSS 动画、JS 动画、原生 View Transitions，它都等到结束才换内容，所以过渡写多长它都跟得上。

## 真正的工作量在容器之外

装库花了五分钟。剩下两天全在处理「容器没被替换、但行为长在被替换内容上」的那些东西。

### 导航整块消失

第一版只把内容区交给 swup，导航留在里面。换页之后导航不见了。控制台量出来是 `top:-35`、`opacity:0`：主题给导航写的是 `position:relative`，靠父级定位；容器一换，新 DOM 里的导航没有固定定位，被压到了视口外。

解法是把导航从容器里搬出来，全站挂到 body 下：

```css
html.swup-enabled body > #nav {
  position: fixed; top: 0; left: 0; right: 0; z-index: 40;
}
```

代价是每次换页要自己同步导航高亮。

### 脚本一辈子只跑一次

官方文档里有一页专门叫 [Reloading Scripts](https://swup.js.org/getting-started/reloading-javascript/)，第一句是：你不能依赖 `DOMContentLoaded`。

因为页面实例被保活了，那个事件只在第一次进站时触发一次。之后每次换页，新 DOM 里的 `<script>` 不执行，`window.onload` 也不会再响。

站里六个自写脚本全部要改成可重入：初始化各自包成函数挂到 window 上，换页后统一调一遍。

```js
swup.hooks.on('page:view', () => {
  window.__seInit?.();
  window.__smInit?.();
  window.__awInit?.();
  window.__ctInit?.();
});
```

### 评论区空白

giscus 的评论框是脚本注入的 iframe。换页后新 DOM 里那段 script 不执行，评论区就空着，只能自己检测、自己再插一遍。

这是 swup 的通用问题：任何靠 script 标签自举的第三方组件，换页后都要手动重挂。

### 白闪不是 swup 的锅

换页时闪一下白，一开始以为库没做好。后来发现是页面底色是白的，容器替换那一瞬间露出白纸。把背景图改成固定层、body 改透明之后，闪的就变成背景图本身，问题消失。

中间还加过一层全屏暗幕去盖白闪。底色修好之后暗幕就成了多余遮挡，拆掉了。

## 它值不值得装

我装了两天，现在愿意留着，但它有前提。

适合：内容为主、结构统一的静态站。站里每页都是「banner + 文章容器 + 右栏」，容器结构一致，换页几乎不出现排版跳变。

不适合：页面里堆着大量依赖全局状态的组件，或者你改不了主题模板。改不了模板就没法把导航搬出容器，第一步就卡住。

还有一点值得说：swup 是增强层，不是依赖项。禁掉 JS 或者脚本加载失败，链接照样跳转，只是退回整页刷新。这个降级是白送的。

体积方面，4.10.0 的 UMD 包 25731 字节，比站里那张首屏海报还小。

## 我的配置

```js
const swup = new Swup({
  containers: ['#body-wrap'],
  animationSelector: '#body-wrap',
  cache: true,
  preload: true
});
```

缓存开着，退到访问过的页面是瞬间的；预取在鼠标悬停链接时就提前抓。这两个默认开启，我没有改。

剩下真正需要自己写的，是那个 `page:view` 里的重挂清单，以及一条顶部进度条。进度条不用插件，两像素高的 div，宽度跟着 visit 的进度走。
