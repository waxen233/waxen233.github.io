# waxen233.github.io

个人博客的源码与构建产物，线上地址 [https://waxen233.top](https://waxen233.top)。

站点由两部分组成：Hexo 生成的静态页面（含 React 相册）托管在 GitHub Pages；评论、瞬间、心愿墙、友链、音乐和游戏库这些需要后台的内容跑在一台香港服务器上，用子域名接入。《星音回廊》单独托管在 Cloudflare Pages，博客里的 `/play/` 只负责过场与跳转。

其中 `_widgets/`（React 挂载器）和 `tools/halo-sync.mjs`（Halo 内容同步）是独立的零件，换个站也能用，见 [可以拿走的部分](#可以拿走的部分)。

## 目录

- [功能](#功能)
- [技术栈](#技术栈)
- [环境要求](#环境要求)
- [本地开发](#本地开发)
- [构建与部署](#构建与部署)
- [目录结构](#目录结构)
- [自定义脚本](#自定义脚本)
- [内嵌 React 组件](#内嵌-react-组件)
- [可以拿走的部分](#可以拿走的部分)
- [测试](#测试)
- [许可](#许可)

## 功能

- Markdown 写作，推送到 main 后自动构建并发布
- 首屏视频背景，点击展开进入正文，滚动时背景虚化
- 基于 swup 的无刷新页面切换，播放器与侧栏状态保持
- 站内全文搜索，索引在构建时生成，查询在浏览器本地完成
- Service Worker 离线缓存，断网可访问已读页面
- 文章评论（Twikoo）、心愿墙（Halo）、留言板、访问统计（GoatCounter）
- 深浅色主题，切换时用 View Transitions 做斜扫转场，支持减少动态效果；RSS 与站点地图
- 相册页：React 无限封面流，独立全屏页面
- 游戏入口 `/play/`：直达《星音回廊》异次元 WebGL 动作肉鸽（Cloudflare Pages 独立站，博客保留过场与跳转兜底）
- 千早爱音介绍页 `/anon/`：独立静态页，不套主题外壳
- 千早爱音彩蛋页 `/mygo/`：轻杂志式排版、3D 全息卡片与本地音频频谱试听，独立静态页，不套主题外壳
- 游戏库：Steam 时长与封面，数据来自 Steam Web API，由 Halo 插件渲染
- 导航「发现」下聚合瞬间、留言板、心愿墙、音乐、相册、游戏库

## 技术栈

| 分类 | 组件 |
| --- | --- |
| 静态生成 | Hexo 8.1.2，主题 Butterfly 5.7.2 |
| 正文排版 | 霞鹜文楷 Screen，经 jsDelivr 按需加载分片 |
| 标题、代码与图标 | Zen Maru Gothic、JetBrains Mono、FontAwesome 7.3.1 |
| 页面交互 | swup 4.10、View Transitions（日夜斜扫转场），自研滚动缓动与首屏展开 |
| 站内搜索 | MiniSearch |
| 站内小部件 | 一言 hitokoto（语录）、Open-Meteo（天气） |
| 页面组件 | React 19 + Vite 8（独立 `_widgets` 工程，IIFE 产物） |
| 托管与网关 | GitHub Pages，Caddy（TLS 与反向代理） |
| 服务端 | Halo 2.27.4、Twikoo 2.0.20、GoatCounter、SillyTavern |
| 独立游戏 | 《星音回廊》：Vite + TypeScript + PixiJS v8，托管在 Cloudflare Pages，源码单独维护不在本仓库 |
| 游戏数据 | Steam Web API，配合 Halo 的 Steam 游戏管理插件 |
| 后台接口 | Halo MCP Server 1.3.1，编辑器和脚本能直接读写内容 |
| 构建检查 | node:test，23 项构建产物冒烟与单元测试；Python 排行榜服务另跑 unittest |
| 持续集成 | GitHub Actions，推送到 main 触发，另有 30 分钟定时 |

## 环境要求

- Node.js 22（与 CI 一致；同步脚本要求 20 以上）
- npm 9 及以上

## 本地开发

```bash
npm install
npx hexo server
```

服务默认监听 `http://localhost:4000`。

修改 `source/css`、`source/js` 或 `source/widgets/widgets.js` 后，运行 `npm run assets:sync`，它会按文件内容重新计算 `_config.butterfly.yml` 等处的 `?v=` 哈希；CI 用 `npm run assets:check` 核对。GitHub Pages 对静态资源有 10 分钟缓存，哈希不换会读到旧文件。

## 构建与部署

推送到 `main` 就够，剩下的由 GitHub Actions 完成：

1. `actions/checkout` 拉仓库，Node 22 + `npm ci`
2. `npm run assets:check`：核对静态资源的 `?v=` 哈希
3. `node tools/halo-sync.mjs`：把 Halo 的文章、瞬间、友链拉成本地静态内容，`HALO_EXCLUDE=hello-halo` 挡掉示例文章
4. `node tools/halo-ncm-sync.mjs`：把 Halo 网抑云插件的「我的歌单」同步到本地播放器清单（只匹配仓库里已下载的音频），失败不阻断构建
5. `npx hexo clean && npx hexo generate`
6. `npm test`：构建产物冒烟与单元测试（23 项），失败即停止发布
7. `python3 -m unittest discover -s test -p "test_*.py" -v`：排行榜服务测试（7 项）
8. 打包并发布到 GitHub Pages

工作流另有一条 `schedule`（每 30 分钟），用来跟上 Halo 那边的新内容；也可以在 Actions 页面手动 dispatch。

仓库不再使用 `hexo deploy`：`public/` 在 `.gitignore` 里，构建产物不提交，只有源文件和配置进版本库。

## 目录结构

```
├── _config.yml              # Hexo 主配置
├── _config.butterfly.yml    # 主题配置、注入的样式与脚本
├── scripts/                 # 构建期钩子（搜索索引生成）
├── _widgets/                # React 组件工程（Vite library，不参与 Hexo 生成）
├── tools/                   # 构建前同步：Halo 内容、歌单、统计、封面
├── test/                    # 构建产物冒烟测试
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
│   ├── anon/                # 千早爱音独立页，skip_render 不套主题
│   ├── mygo/                # 千早爱音彩蛋页，skip_render 不套主题
│   ├── play/                # 《星音回廊》轻量跳转入口
│   ├── play-legacy/         # 旧版小游戏备份
│   ├── widgets/             # React 组件产物
│   ├── sw.js                # Service Worker
│   └── about|privacy|...    # 独立页面
└── themes/                  # 主题（取自 npm 包）
```

`source/anon/` 的源文件不在这个仓库里：它在本地单独维护，用一条同步脚本改写图片路径后写进 `source/anon/`。直接改这个目录，下次同步会被覆盖。

## 自定义脚本

`source/js` 下除 `swup.umd.js`、`swup-preload.umd.js`、`minisearch.umd.js` 三个第三方运行时外，都是原生实现，无打包与框架依赖。

| 文件 | 职责 |
| --- | --- |
| `scroll-expand.js` | 首屏小窗展开为全屏，进入站点时锁定滚动 |
| `swup-init.js` | 无刷新换页、导航栏迁移、页面切换进度条 |
| `player.js` | 左下角音乐播放器 |
| `player-demo.js` | 播放器样式演示页 |
| `sidebar-merge.js` | 侧栏卡片合并 |
| `nav-darkmode.js` | 深浅色主题切换与 View Transitions 斜扫转场 |
| `nav-mobile-menu.js` | 手机端三条杠菜单按钮 |
| `aside-widgets.js` | 「此刻」天气问候与「拾句」语录卡片 |
| `card-tags.js` | 文章卡片右下角标签 |
| `about-tech.js` | 关于页技术栈折叠面板 |
| `author-motto.js` | 作者卡「自己的发言」打字机 |
| `halo-waxen-playlists.js` | 在 Halo 音乐页挂载只读的访客歌单 |
| `moments.js` | Halo 瞬间页渲染 |
| `links.js` | 友链展示与友链申请表单 |
| `album-window.js` | 相册入口整页跳转 |
| `star-corridor-portal.js` | 顶栏「星音回廊」确认弹窗、过场动画与跳转正式站 |
| `play.js` | 旧版小游戏备份的棋盘、计分与按键 |
| `stats-watchdog.js` | 访客统计兜底：不蒜子超时后切换 GoatCounter |
| `search.js` | 站内搜索 |
| `pwa.js` | 注册 Service Worker |
| `swup.umd.js` | swup 运行时 |
| `swup-preload.umd.js` | swup 预加载运行时 |
| `minisearch.umd.js` | MiniSearch 运行时 |

基础动效集中在 `source/css/scroll-expand.css`，其他页面与部件各自独立在 `source/css/` 下维护。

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
- 修改组件后必须重新构建、复制产物，并运行 `npm run assets:sync` 刷新 `_config.butterfly.yml` 里的 `widgets.js?v=…` 哈希，否则 GitHub Pages 缓存会让浏览器继续用旧产物。
- Vite 的 lib 模式不会自动替换 `process.env.NODE_ENV`，`_widgets/vite.config.ts` 里已显式 `define`，否则浏览器会报 `process is not defined`。

## 可以拿走的部分

这个仓库里有两块东西跟「Waxen 的博客」本身无关，换一个站也能直接用。

### React 挂载器（`_widgets/`）

解决的问题：静态站点只想用一个 React 组件（比如一个相册），不想为了它把整站迁到 Next.js 或 Astro。

- 依赖：`react` 19、`react-dom` 19、`vite` 8、`typescript`，见 `_widgets/package.json`
- 拿走：复制整个 `_widgets/` 目录，`npm install && npm run build`，产物 `dist/widgets.js` 放进任意外链可访问的静态目录
- 挂载：页面里写 `<div data-widget="名字" data-props='{"k":"v"}'></div>`，脚本扫描 `[data-widget]` 并 `createRoot`；`data-props` 是可选 JSON
- 注册：组件加进 `_widgets/src/index.tsx` 的 `registry`，键名就是 `data-widget` 的值

加一个组件只要三步：

```tsx
// 1. _widgets/src/components/Hello.tsx
export default function Hello({ name = 'world' }: { name?: string }) {
  return <p style={{ font: '16px system-ui' }}>hello {name}</p>
}

// 2. _widgets/src/index.tsx
import Hello from './components/Hello'
const registry = { album: Album, demo: Demo, hello: Hello }
```

```html
<!-- 3. 页面里挂载 -->
<div data-widget="hello" data-props='{"name":"waxen"}'></div>
```

已知限制：`source/js/swup-init.js` 里那段「换页后重新扫描挂载点」是给 swup 用的，不用 swup 的站要删掉；组件样式必须写在组件内部，否则会污染全站；带定时器或事件监听的组件，卸载时自己清。

### 排行榜服务（`tools/rank-api/`）

《星音回廊》的星音排行榜和旧版小游戏的 2048 榜共用这套服务。后端不是 Halo 插件，而是 `tools/rank-api/` 里那个可复用的小服务：Python 标准库、单文件、不用数据库，数据是一张 `board.json`。

它被抽成了独立零件，换任何静态站都能用：配置全走环境变量，带 Dockerfile、compose 示例和接口文档，见 [`tools/rank-api/README.md`](tools/rank-api/README.md)。

- 默认规则：128 分起收（不设最高分上限）、昵称 12 字以内、同名留最高、同一 IP 每分钟 3 次与每小时 20 次（限流计数只在内存里，最多留一小时）、只保留前 100 条。
- 本站部署：`tools/rank-api-bootstrap.sh` 一条命令装 systemd 服务，并在 Caddy 里加 `/rank-api/*` 反向代理到 `127.0.0.1:8788`，这是旧版 2048 榜。星音榜用同一份代码另起了一个 `star-rank-api` 实例（`127.0.0.1:8789`，数据单独一份 `star_board.json`），Caddy 走 `/star-rank-api/*`。
- 星音榜每条成绩除了昵称、分数、提交时间，还可以带关卡 `stage`、角色 `char` 与 `charName`、模式 `mode` 这些游戏信息；旧 2048 榜只传昵称和分数。
- 接口：`GET /top?page=1&size=10`、`POST /score`（带不带 `/rank-api` 前缀都认）。星音榜把前缀换成 `/star-rank-api`，游戏站直接请求 `https://halo.waxen233.top/star-rank-api/`。

### Halo 同步器（`tools/halo-sync.mjs`）

解决的问题：Hexo 当展示层、Halo 当后台时，让构建前把内容拉成静态文件，线上保持纯静态，不依赖 Halo 在线。

- 依赖：Node 20+，`htmlparser2`（目前由 `hexo-renderer-*` 间接带上，独立使用时要在自己的 `package.json` 里显式安装）
- 运行：`HALO_URL=https://你的halo地址 node tools/halo-sync.mjs`
- `--dry-run` 写到 `.tmp/halo-sync-preview`，不碰正式目录；`HALO_EXCLUDE=slug1,slug2` 排除指定文章
- 产出三份：`source/_posts/halo/*.md`（文章，HTML 转 Markdown）、`source/moments/data.json`（瞬间）、`source/links/data.json`（友链）
- 只读 Halo 的公开接口，不需要 token；草稿、私密、已删除的内容不会被拉下来

换一个后端也行：把 `HALO_URL` 指向任何提供同样 API 形状的服务，或者照这四百行改掉 endpoint 里的路径。

## 测试

测试不启动浏览器。一键门禁是 `npm run check`，会先核对资源版本哈希，再 `hexo clean && hexo generate`，然后跑 JS 与 Python 测试。也可以分步：

```bash
npm run assets:check
npx hexo clean && npx hexo generate
npm test        # 23 项：构建产物冒烟与单元测试
npm run test:py # 7 项：排行榜服务 unittest
```

JS 测试覆盖关键页面是否存在、挂载点与脚本是否注入、瞬间/友链 JSON 结构、静态资源版本哈希、游戏入口链接，以及第一方脚本的语法；Python 测试覆盖排行榜的计分、去重、限流与存储。GitHub Actions 在 `hexo generate` 后依次执行两边测试，失败会阻止部署。

## 许可

分两种，别混着用：

- 代码（`source/js`、`source/css`、`_widgets/`、`tools/`、`test/`）用 [MIT](LICENSE)，随便拿走，保留版权声明即可。
- 文章正文用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh)，署名、非商用、同样方式共享。
- 页面里的插画不在上面两条里，版权归原作者，明细见 [CREDITS.md](CREDITS.md)。

## 图片

页面里的插画来自网络收集，作者与原始链接记在 [CREDITS.md](CREDITS.md)。作者要求撤图的话，在那里说一声，会直接删。
