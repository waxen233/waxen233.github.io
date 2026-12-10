# waxen233.github.io

个人博客的源码与构建产物，线上地址 [https://waxen233.top](https://waxen233.top)。

站点由两部分组成：Hexo 生成的静态页面托管在 GitHub Pages；评论、心愿墙、访问统计运行在一台香港服务器上，通过子域名接入。

## 目录

- [功能](#功能)
- [技术栈](#技术栈)
- [环境要求](#环境要求)
- [本地开发](#本地开发)
- [构建与部署](#构建与部署)
- [目录结构](#目录结构)
- [自定义脚本](#自定义脚本)
- [许可](#许可)

## 功能

- Markdown 写作，提交后自动构建
- 首屏视频背景，点击展开进入正文，滚动时背景虚化
- 基于 swup 的无刷新页面切换，播放器与侧栏状态保持
- 站内全文搜索，索引在构建时生成，查询在浏览器本地完成
- Service Worker 离线缓存，断网可访问已读页面
- 文章评论（Twikoo）、心愿墙（Halo）、访问统计（GoatCounter）
- 深浅色主题、RSS 与站点地图
- 相册页：React 无限封面流，独立全屏页面

## 技术栈

| 分类 | 组件 |
| --- | --- |
| 静态生成 | Hexo 8.1.2，主题 Butterfly 5.7.2 |
| 正文排版 | 霞鹜文楷 Screen，经 jsDelivr 按需加载分片 |
| 标题与代码 | Zen Maru Gothic、JetBrains Mono |
| 页面交互 | swup 4.10，自研滚动缓动与首屏展开 |
| 站内搜索 | MiniSearch |
| 页面组件 | React 19 + Vite 8（独立 `_widgets` 工程，IIFE 产物） |
| 托管与网关 | GitHub Pages，Caddy（TLS 与反向代理） |
| 服务端 | Halo 2.27.4、Twikoo 2.0.20、GoatCounter、SillyTavern |

## 环境要求

- Node.js 18 及以上
- npm 9 及以上
- 如需部署到自有服务器，另需 Git 与可访问 GitHub 的网络环境

## 本地开发

```bash
npm install
npx hexo server
```

服务默认监听 `http://localhost:4000`。

修改 `source/css` 或 `source/js` 下的文件后，需同步递增 `_config.butterfly.yml` 中对应的 `?v=` 参数。GitHub Pages 对静态资源有 10 分钟缓存，不递增会读到旧文件。

## 构建与部署

```bash
npx hexo clean
npx hexo generate
npx hexo deploy
```

`hexo deploy` 将 `public/` 推送到 `main` 分支。若直连 GitHub 失败，可在 `.deploy_git` 目录手动推送：

```bash
cd .deploy_git
git -c http.proxy=http://127.0.0.1:7897 \
    -c https.proxy=http://127.0.0.1:7897 \
    push origin HEAD:main
```

注意 `hexo deploy` 只推送 `public/`，仓库根目录的 `README.md` 需单独提交，否则不会随站点一起更新。

## 目录结构

```
├── _config.yml              # Hexo 主配置
├── _config.butterfly.yml    # 主题配置、注入的样式与脚本
├── scripts/                 # 构建期钩子（搜索索引生成）
├── _widgets/               # React 组件工程（Vite library，不参与 Hexo 生成）
├── source/
│   ├── _posts/              # 文章
│   ├── css/                 # 全站自定义样式
│   ├── js/                  # 自定义脚本与第三方库
│   ├── img/                 # 站点图片
│   ├── video/               # 首屏视频
│   ├── music/               # 播放器音频
│   ├── moments/             # 瞬间页与 data.json
│   ├── links/               # 友链页与 data.json
│   ├── album/               # React 相册入口
│   └── about|privacy|...    # 独立页面
└── themes/                  # 主题（取自 npm 包）
```

## 自定义脚本

`source/js` 下共十六个文件，均为原生实现，无打包与框架依赖（`swup.umd.js`、`minisearch.umd.js` 是第三方运行时）。

| 文件 | 职责 |
| --- | --- |
| `scroll-expand.js` | 首屏小窗展开为全屏，进入站点时锁定滚动 |
| `swup-init.js` | 无刷新换页、导航栏迁移、页面切换进度条 |
| `player.js` | 左下角音乐播放器 |
| `sidebar-merge.js` | 侧栏卡片合并 |
| `nav-darkmode.js` | 深浅色主题切换 |
| `aside-widgets.js` | 「此刻」天气问候与「拾句」语录卡片 |
| `card-tags.js` | 文章卡片右下角标签 |
| `about-tech.js` | 关于页技术栈折叠面板 |
| `author-motto.js` | 作者卡「自己的发言」打字机 |
| `moments.js` | Halo 瞬间页渲染 |
| `links.js` | 友链展示与友链申请表单 |
| `album-window.js` | 相册入口整页跳转 |
| `search.js` | 站内搜索 |
| `pwa.js` | 注册 Service Worker |
| `swup.umd.js` | swup 运行时 |
| `minisearch.umd.js` | MiniSearch 运行时 |

样式集中在 `source/css/scroll-expand.css`，按页面区块分段组织。

## 内嵌 React 组件

站内部分页面不是纯 Markdown，而是通过 `_widgets/` 里的 React 组件挂载。

- `_widgets/` 是独立的 Vite library 工程（React 19 / Vite 8），Hexo 只读取 `source/`、`themes/`、`_config.yml`，所以它不参与站点生成。
- 组件登记在 `_widgets/src/index.tsx` 的 `registry` 中，键名对应页面里的 `data-widget` 值。
- 构建：

```bash
cd _widgets
npm run build
cp dist/widgets.js ../source/widgets/widgets.js
```

- 页面里写 `<div data-widget="album"></div>`，`boot()` 会扫描 `[data-widget]` 并调用 `createRoot` 挂载；`source/js/swup-init.js` 在无刷新换页后重新扫描。
- 样式写在组件内部的 `<style>` 里，不依赖主题 CSS，避免污染全站。
- 当前组件：`album`（相册无限封面流）、`demo`（占位示例）。
- 修改组件后必须递增 `_config.butterfly.yml` 里的 `widgets.js?v=N`，否则 GitHub Pages 缓存会让浏览器继续用旧产物。
- Vite 的 lib 模式不会自动替换 `process.env.NODE_ENV`，`_widgets/vite.config.ts` 里已显式 `define`，否则浏览器会报 `process is not defined`。

## 测试

测试只检查构建产物，不启动浏览器：

```bash
npx hexo generate
npm test
```

覆盖关键页面是否存在、挂载点与脚本是否注入、瞬间/友链 JSON 结构，以及第一方脚本的语法。GitHub Actions 在 `hexo generate` 后执行，失败会阻止部署。

## 许可

文章内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh) 许可协议。代码部分可自由使用。
