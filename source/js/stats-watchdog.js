/* 访客数的兜底：先等不蒜子，2.5 秒没回就换自己的 GoatCounter
   不蒜子挂在 busuanzi.ibruce.info 上，那个域名偶尔会卡到一分钟，
   主题的脚本没有超时，只能由我们在外面收尾。
   GoatCounter 自己有站点总数，单篇按路径取，样本少但拿得到。 */
(function () {
  var IDS = {
    uv: "busuanzi_value_site_uv",
    pv: "busuanzi_value_site_pv",
    page: "busuanzi_value_page_pv"
  };
  var WAIT = 2500;
  var GC = "https://stats.waxen233.top";
  var timer = null;
  var upgrading = false;

  function node(key) {
    return document.getElementById(IDS[key]);
  }

  function blank(el) {
    if (!el) return false;
    if (el.querySelector("i")) return true;
    return !el.textContent.trim();
  }

  function put(key, value, note) {
    var el = node(key);
    if (!el || !blank(el) || value == null) return;
    el.textContent = String(value);
    el.classList.remove("stats-timeout");
    if (note) el.title = note;
  }

  function dash() {
    for (var key in IDS) {
      var el = node(key);
      if (!el) continue;
      if (blank(el)) {
        el.textContent = "\u2014";
        el.classList.add("stats-timeout");
      }
    }
  }

  function timeout(ms) {
    return new Promise(function (_, reject) {
      setTimeout(function () {
        reject(new Error("timeout"));
      }, ms);
    });
  }

  function fallback() {
    if (upgrading) return;
    upgrading = true;
    var note = "\u6570\u636e\u6765\u81ea GoatCounter\uff08\u4e0d\u849c\u5b50\u8d85\u65f6\uff09";
    Promise.all([
      Promise.race([
        fetch(GC + "/counter/TOTAL.json", { cache: "no-store" }).then(function (r) {
          return r.json();
        }),
        timeout(4000)
      ]),
      Promise.resolve(null)
    ])
      .then(function (res) {
        var total = res[0];
        // 单篇浏览 GoatCounter 只记整页加载，经 swup 进来的一次都不算，数字不可信，宁可不写
        put("uv", total && total.count, note);
        put("pv", total && total.count, note);
        dash();
      })
      .catch(function () {
        dash();
      })
      .then(function () {
        upgrading = false;
      });
  }

  function arm() {
    clearTimeout(timer);
    timer = setTimeout(fallback, WAIT);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arm);
  } else {
    arm();
  }

  // swup 换页后这几个节点会重新插进来，再兜一次
  ["swup:page:view", "swup:content:replace", "swup:visit:end"].forEach(function (name) {
    document.addEventListener(name, arm);
  });
})();
