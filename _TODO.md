# 待办（2026-11-23 更新）

## 已完成并上线（commit 6392ac8）

- **首屏占位卡 `#se-plate`**：进站时先用海报首帧顶住，JS 建好 `#se-frame` 后撤掉，消除"黑一下"
- **背景整页固定 + 滚动虚化**：`#page-header` 改 `position:fixed`，`#content-inner{margin-top:100vh}`；
  `sceneBlur()` 按滚动深度 0→16px（8%→95% 屏高），糊过一半时暂停视频省显卡，回来自动续播
- **页脚磨砂**：`rgba(255,255,255,.58)` + `blur(16px)`，暗色 `rgba(14,16,22,.56)`
- **卡片磨砂 + 22px 圆角**：浅色 `rgba(255,255,255,.72)`、深色 `rgba(20,23,31,.62)`，均 `blur(18px)`；只作用于首页

## 下一步（可选）

- [ ] 卡片更透：`.72` → `.62`；更糊：`18px` → `28px`
- [ ] 把 React Bits 组件正式接进博客页面（`I:\blog\_widgets` 已跑通，`data-widget` 挂载）

## 环境备忘

- 改 `scroll-expand.css` / `scroll-expand.js` / `widgets.js` 后**必须递增 `_config.butterfly.yml` 里的 `?v=`**，
  改完用 `grep -o "scroll-expand[^\"]*" public/index.html` 验证（今天踩过两次：css 一直停在 v=17）
- 本地预览：`npx hexo server --port 4026`，页面带 `?r=版本号` 绕过页面级缓存

## 推送约定（2026-12-14 起）

- 往 GitHub 推失败时（`Failed to connect to github.com:443`），**最多重试 3 次**，每次隔 8 秒以上，别连续刷。
- 3 次还没上去就停下来，先告诉用户「推不上去」，并说明是网络问题还是仓库问题，等用户决定（换网络、开代理、还是先放着）。
- 不要在用户不知情的情况下一直重试，也不要因为推送失败就回滚本地提交。
- 推送前先 `git status` 看有没有不该进仓库的文件（`_diag/`、`_art/`、临时截图）。
- 部署：只推源码，Actions 负责构建与发布（`git push origin HEAD:main`）。网络不稳时加 `-c http.lowSpeedLimit=1000 -c http.lowSpeedTime=20`，但重试次数仍受上面那条限制；`public/` 与 `.deploy_git/` 都已弃用
- 本会话里 browser 的 `clip` 截图常返回黑图，核对优先用整页截图

## 2026-12-09 新方向：Halo 当后台，Hexo 当展示层

- [x] **最小闭环（2026-12-09 已跑通）**：`tools/halo-sync.mjs` 读取 Halo 公开 Content API（已发布文章，无需 token）→ `content.raw` 转 Markdown/front-matter → `source/_posts/halo/*.md`；`.github/workflows/pages.yml` 在 `npm ci` 后执行同步，push + 每 30 分钟定时 + 手动触发；当前用 `HALO_EXCLUDE=hello-halo` 排除 Halo 自带示例
- [x] **瞬间（2026-12-09 已跑通）**：`tools/halo-sync.mjs` 同时把 Halo moments 写成 `source/moments/data.json`；新增 `source/moments/index.md`、`source/css/moments.css`、`source/js/moments.js`，在现有 Hexo 页面里原生渲染 `/moments`，并接入 swup 重渲染
- [x] **友链（2026-12-09 已跑通展示页）**：`tools/halo-sync.mjs` 读取 Halo 链接管理（`linkgroups` + `links`）写成 `source/links/data.json`；新增 `source/links/index.md`、`source/css/links.css`、`source/js/links.js`，在现有 Hexo 页面渲染 `/links`，并接入 swup 重渲染
- [x] **音乐（2026-12-09 已跑通页面）**：新增 `source/music/index.md`、`source/css/music.css`、`source/js/music-page.js`；歌单读 `source/music/list.json`，点击复用左下角 dock（`window.__sitePlayer`）；Halo 的「网抑云」插件是独立播放器、没有公开歌单 API，暂未同步
- [x] **友链自助提交（2026-12-10 已接上）**：`source/links` 的原生申请表单已接 Halo `link-applications` REST API，含验证码、字段校验和 `application/problem+json` 错误映射；Halo 后台「允许访客提交」已开
- [ ] **友链申请正式验收**：审核一条真实申请 → 等 `halo-sync` → 确认出现在 `/links`；同时删掉测试单「接口测试 / example.com」
- [ ] **友链通知管理员**：Halo 后台「友链申请 → 申请通知」里选一个接收通知的管理员并保存
- 约束：文章唯一源是 Halo，`source/_posts` 只放同步产物，不手改；评论继续用 Twikoo

## 2026-12-12 P2 整体验收（已过）

- [x] 首屏、swup、播放器、作者卡打字机、公告做了一轮完整回归（2026-12-12）
- [x] 顺手修两处：`/play/` 暗色下 2、4、8 格子的数字看不见（`source/css/play.css` 补深色字，版本提到 `?v=3`）；`/album/` 标题从「相册 | Waxen」改成「相册 | waxenのblog」
- [ ] 可选：卡片再透一点（`.72` → `.62`）、模糊再重一点（`18px` → `28px`）

## 2026-12-11 收尾提醒

- [x] `.gitignore` 收尾（2026-12-12）：已删掉 `.deploy*/`，`_interview/`、`.env`、`.tmp/` 保留
- [ ] `_interview/二面复盘.md` 收尾：仍是本地文件（被 `.gitignore` 忽略），内容由你自己定稿，我不碰
## 需要人工做的（2026-12-12 记）

- [ ] 上传社交预览图：仓库 Settings → Social preview → Edit，选 `D:\Deepseekharness工作区1\social-preview.jpg`。这一步没有 API，只能网页点。
- [ ] `CREDITS.md` 的作者与来源两栏还空着，等想起来了补；补完把状态改成「已标注」。
