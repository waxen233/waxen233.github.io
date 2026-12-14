/* 不蒜子兜底：2.5 秒还没回数字，就把转圈换成「—」
   它挂在 busuanzi.ibruce.info 上，那个域名偶尔会卡到几十秒，
   而主题的脚本没有超时，只能由我们在外面收尾。 */
(function () {
  var IDS = [
    "busuanzi_value_site_uv",
    "busuanzi_value_site_pv",
    "busuanzi_value_page_pv"
  ];
  var WAIT = 2500;
  var timer = null;

  function giveUp() {
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (!el) continue;
      var spinning = el.querySelector("i.fa-spinner, i.fa-spin, i.fa-solid");
      if (spinning || !el.textContent.trim()) {
        el.textContent = "\u2014";
        el.classList.add("stats-timeout");
      }
    }
  }

  function arm() {
    clearTimeout(timer);
    timer = setTimeout(giveUp, WAIT);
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
