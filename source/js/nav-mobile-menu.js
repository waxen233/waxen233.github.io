/* 手机端菜单按钮：自己画三条杠，点击交给 Butterfly 的 #toggle-menu 去开侧栏。
   主题那个按钮只在 #nav.hide-menu 时出现，宽度判断稍有偏差整条就没了，所以这里兜一层。 */
(function () {
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function openSidebar() {
    var toggle = document.getElementById('toggle-menu');
    if (toggle) {
      toggle.click();
      return;
    }
    var sidebar = document.getElementById('sidebar-menus');
    if (!sidebar) return;
    var isOpen = sidebar.classList.contains('open');
    if (isOpen) {
      sidebar.classList.remove('open');
      var maskOut = document.getElementById('menu-mask');
      if (maskOut) {
        maskOut.classList.remove('to_show');
        maskOut.classList.add('to_hide');
      }
      document.documentElement.classList.remove('menu-open');
    } else {
      sidebar.classList.add('open');
      var maskIn = document.getElementById('menu-mask');
      if (maskIn) {
        maskIn.classList.remove('to_hide');
        maskIn.classList.add('to_show');
      }
      document.documentElement.classList.add('menu-open');
    }
  }

  function build() {
    if (document.getElementById('nav-menu-btn')) return;
    var menus = document.getElementById('menus');
    if (!menus) return;

    var btn = document.createElement('button');
    btn.id = 'nav-menu-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', '展开菜单');
    btn.innerHTML = '<span></span>';
    btn.addEventListener('click', openSidebar);

    var dark = menus.querySelector('#nav-darkmode');
    if (dark && dark.parentNode === menus) menus.insertBefore(btn, dark);
    else menus.appendChild(btn);
  }

  window.__nmInit = build;

  ready(build);
})();
