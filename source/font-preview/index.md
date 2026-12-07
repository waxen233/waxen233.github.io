---
title: 字体对比
date: 2026-11-28 13:30:00
type: page
comments: false
---

<style>
@import url('https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/style.css');
@import url('https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/style.css');

.fp-lead {
  margin: 0 0 26px;
  color: #6a7285;
  font-size: 14px;
  line-height: 1.9;
}
.fp-item { margin: 0 0 34px; }
.fp-label {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 13px;
  letter-spacing: .04em;
  color: #7a8296;
}
.fp-label b { font-size: 15px; color: #3c4354; font-weight: 600; }
.fp-tag {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(120, 140, 200, .14);
  font-size: 11.5px;
}
.fp-body {
  font-size: 16px;
  line-height: 2;
  color: #33383f;
}
.fp-body p { margin: 0 0 12px; }
.fp-sys { font-family: -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif !important; }
.fp-wenkai { font-family: 'LXGW WenKai', serif !important; }
.fp-screen { font-family: 'LXGW WenKai Screen', serif !important; }
.fp-small { font-size: 13px; line-height: 1.9; color: #5b6273; }
</style>

<p class="fp-lead">同一段文字、同一字号（正文 16px / 行高 2），放在一起比。下拉能看见小字号那一组。</p>

<div class="fp-item">
  <div class="fp-label"><b>系统默认（微软雅黑）</b><span class="fp-tag">当前线上</span></div>
  <div class="fp-body fp-sys">
    <p>导数的身份是比值，是一个"每走一个单位、高度涨多少"的换算率。它没有单位上的独立含义，只有一个数字。</p>
    <p>对 f(x) = x²，x = 3：f′(3) = 6。意思是在这一点附近，x 每多 1，y 大约多 6。</p>
  </div>
</div>

<div class="fp-item">
  <div class="fp-label"><b>霞鹜文楷（标准版）</b><span class="fp-tag">OFL · CDN</span></div>
  <div class="fp-body fp-wenkai">
    <p>导数的身份是比值，是一个"每走一个单位、高度涨多少"的换算率。它没有单位上的独立含义，只有一个数字。</p>
    <p>对 f(x) = x²，x = 3：f′(3) = 6。意思是在这一点附近，x 每多 1，y 大约多 6。</p>
  </div>
</div>

<div class="fp-item">
  <div class="fp-label"><b>霞鹜文楷 Screen</b><span class="fp-tag">OFL · 屏幕优化 · 推荐</span></div>
  <div class="fp-body fp-screen">
    <p>导数的身份是比值，是一个"每走一个单位、高度涨多少"的换算率。它没有单位上的独立含义，只有一个数字。</p>
    <p>对 f(x) = x²，x = 3：f′(3) = 6。意思是在这一点附近，x 每多 1，y 大约多 6。</p>
  </div>
</div>

<div class="fp-item">
  <div class="fp-label"><b>小字号对照（13px 正文摘要）</b></div>
  <div class="fp-body fp-small fp-screen">
    <p>按教材第二章的目录顺序整理：导数怎么定义、怎么求、求高阶、隐函数与参数方程、最后是微分。每节末尾附一句我自己踩过的坑。</p>
  </div>
  <div class="fp-body fp-small fp-sys">
    <p>按教材第二章的目录顺序整理：导数怎么定义、怎么求、求高阶、隐函数与参数方程、最后是微分。每节末尾附一句我自己踩过的坑。</p>
  </div>
</div>
