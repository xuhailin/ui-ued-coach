/* SITE RAIL — 全站统一 64px 左侧导航
   - 主题不再用户控制，由 body[data-page] 决定
   - rail 通过 CSS 自动跟随 body[data-page] 切换 accent
   - 风格图谱使用独立 emphasised item，方便从左侧 rail 直接联动进入
*/
(function () {
  const NAV_ITEMS = [
    {
      page: 'home',
      href: './index.html',
      label: '灵感图录',
      sub: '图录',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3l2.6 5.4 5.9.9-4.3 4.2 1 5.9-5.2-2.7-5.2 2.7 1-5.9-4.3-4.2 5.9-.9z"/></svg>'
    },
    {
      page: 'viewer',
      href: './viewer.html?file=plans/14-day-outline.md',
      label: '学习地图',
      sub: '学习',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 5l8 1.5L20 5v14l-8 1.5L4 19z"/><path d="M12 6.5v14"/></svg>'
    },
    {
      page: 'motion-lab',
      href: './motion-lab.html',
      label: '动效实验',
      sub: '动效',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="2.5" fill="currentColor"/><circle cx="12" cy="12" r="9" stroke-dasharray="2 3"/><circle cx="21" cy="12" r="1.4" fill="currentColor"/></svg>'
    },
    {
      page: 'webgl-scenes',
      href: './webgl-scenes.html',
      label: 'WebGL 场景',
      sub: '3D',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3 4.5 7.2v8.6L12 20l7.5-4.2V7.2z"/><path d="M12 11.5 4.7 7.4M12 11.5l7.3-4.1M12 11.5V20"/><path d="m8.2 5.1 7.6 4.2"/></svg>'
    },
    {
      page: 'particle-lab',
      href: './particle-lab.html',
      label: '粒子实验室',
      sub: '粒子',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="6" cy="7" r="1.4" fill="currentColor"/><circle cx="18.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="17" r="1.5" fill="currentColor"/><circle cx="6.5" cy="17.5" r="1.1" fill="currentColor"/><path d="M6 7c3.5 1 4.5 3 6 5m6.5-4.5C15.5 9 14 10.5 12 12m0 0c2 2 3.5 3.5 5.5 5M12 12c-2.2 1.8-3.8 3.5-5.5 5.5" stroke-opacity="0.55"/></svg>'
    },
    {
      page: 'style-atlas',
      href: './style-atlas.html',
      label: '风格图谱',
      sub: '图谱',
      featured: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 5h7v6H4zM13 3h7v8h-7zM4 13h7v6H4zM13 13h7v6h-7z"/><path d="M7.5 11v2M16.5 11v2M11 8h2"/></svg>'
    },
    {
      page: 'color-palettes',
      href: './color-palettes.html',
      label: '色卡分类',
      sub: '色卡',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 5h16v4H4zM4 10h5v9H4zM10 10h5v9h-5zM16 10h4v9h-4z"/><path d="M6 7h3M12 7h3M18 7h.2"/></svg>'
    },
    {
      page: 'fonts',
      href: './fonts.html',
      label: '字体预览',
      sub: '字体',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5V4h16v2.5"/><path d="M12 4v16"/><path d="M8.5 20h7"/><path d="M5 14c1.4-2.2 2.9-3.3 4.5-3.3M19 14c-1.4-2.2-2.9-3.3-4.5-3.3"/></svg>'
    },
    {
      page: 'docs',
      href: './docs.html',
      label: '文档库',
      sub: '文档',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/></svg>'
    },
    {
      page: 'agent-memory',
      href: './agent-learning-memory.html',
      label: 'Agent 记忆',
      sub: '记忆',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h7A3.5 3.5 0 0 1 19 6.5v7a3.5 3.5 0 0 1-3.5 3.5H9l-4 4v-4.8A3.5 3.5 0 0 1 5 13.5z"/><path d="M8.5 8h7M8.5 11h4M15.5 15.5l2 2"/></svg>'
    },
    {
      page: 'ui',
      href: './ui.html',
      label: 'UI 组件',
      sub: '组件',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="3.5"/></svg>'
    },
    {
      page: 'templates',
      href: './templates.html',
      label: 'HTML 模板',
      sub: '模板',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>'
    }
  ];

  function injectRail() {
    if (document.getElementById('site-rail')) return;
    if (!document.body) return;

    const currentPage = document.body.dataset.page || '';
    const navHtml = NAV_ITEMS.map(function (item) {
      const isCurrent = currentPage === item.page;
      return (
        '<a class="rail-btn ' + (isCurrent ? 'rail-btn-current' : '') + '"' +
        (item.featured ? ' data-featured="true"' : '') +
        ' href="' + item.href + '"' +
        ' aria-label="' + item.label + '"' +
        ' data-page="' + item.page + '"' +
        (isCurrent ? ' aria-current="page"' : '') +
        '>' +
        item.icon +
        '<span class="rail-tooltip">' + item.label + '<small>' + item.sub + '</small></span>' +
        '</a>'
      );
    }).join('');

    const railHtml =
      '<aside id="site-rail" class="site-rail" aria-label="站点导航">' +
        '<a class="rail-logo" href="./index.html" aria-label="UI/UED Coach 首页"></a>' +
        navHtml +
        '<div class="rail-spacer"></div>' +
      '</aside>';

    document.body.insertAdjacentHTML('afterbegin', railHtml);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectRail);
  } else {
    injectRail();
  }
})();
