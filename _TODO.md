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
- [ ] 爱音站：名台词十句、九张影像顺序

## 环境备忘

- 改 `scroll-expand.css` / `scroll-expand.js` / `widgets.js` 后**必须递增 `_config.butterfly.yml` 里的 `?v=`**，
  改完用 `grep -o "scroll-expand[^\"]*" public/index.html` 验证（今天踩过两次：css 一直停在 v=17）
- 本地预览：`npx hexo server --port 4026`，页面带 `?r=版本号` 绕过页面级缓存
- 部署：`npx hexo deploy` 有时能直推，失败时用
  `cd /i/blog/.deploy_git && git -c http.proxy=http://127.0.0.1:7897 -c https.proxy=http://127.0.0.1:7897 push origin HEAD:main`
- 本会话里 browser 的 `clip` 截图常返回黑图，核对优先用整页截图
