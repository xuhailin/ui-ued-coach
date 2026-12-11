// Shared by the static Motion Lab page and the project skill's reference list.
const cocoMotion = {
  groups: ['滚动与视差', '三维与粒子', '电路与点击反馈', '材质与边框', '导航与信息流'],
  effects: [
    {
      id: 'C01', en: 'coco_parallax', group: 0, cat: 'transition', title: '多层视差与柔焦入场',
      use: '从封面过渡到正文，交代空间远近。', tags: ['滚动', '景深', '首屏'],
      prompt: '滚动时让近处标题上移，辅助卡片向两边退出，下一幕从柔焦变清晰。让读者随时能停下或往回看。',
      stack: 'CSS transforms · filter · scroll'
    },
    {
      id: 'C02', en: 'coco_curtain', group: 0, cat: 'transition', title: '快门揭示与卡内微演示',
      use: '在作品卡里演示一个功能如何运作。', tags: ['遮罩', '悬停', '卡片'],
      prompt: '用一道亮边带开卡片的遮罩，露出内部持续运作的小演示。前后两层保持明暗差，触摸时也能展开。',
      stack: 'CSS clip-path · CSS animation'
    },
    {
      id: 'C03', en: 'coco_flip', group: 0, cat: 'typo', title: '逐字翻面换标题',
      use: '让两个短标题在同一位置交接。', tags: ['文字', '翻牌', '滚动'],
      prompt: '把两句短标题按字对齐，随进度从左到右依次绕竖轴翻面。每个字保持自己的位置，翻到背面才读到新字。',
      stack: 'CSS 3D · backface-visibility'
    },
    {
      id: 'C04', en: 'coco_path', group: 0, cat: 'data', title: '沿 S 形路线点亮步骤',
      use: '串起时间线、操作步骤或学习路线。', tags: ['滚动', '流程', '路线图'],
      prompt: '让一条 S 形线随阅读进度延伸。线头抵达节点时才点亮该步骤，在线头加少量火花，首尾收住，不遮挡文字。',
      stack: 'SVG path · stroke-dashoffset'
    },
    {
      id: 'C05', en: 'coco_layers', group: 1, cat: '3d', title: '三维分层拆解',
      use: '解释一个整体由哪几层组成。', tags: ['层级', '结构', '分解图'],
      prompt: '把结构拆成错开的透明层板。选择一层时让它亮起，并同步显示说明，其余层留在原位，保留整体参照。',
      stack: 'CSS perspective · transform-style'
    },
    {
      id: 'C06', en: 'coco_particles', group: 1, cat: 'particles', title: '三维粒子变形与横滑讲解',
      use: '用一组连续的形态讲解不同概念。', tags: ['粒子', '形态', '暂停'],
      prompt: '让同一批空间粒子从一种形状聚合成另一种，讲解随形态横向切换。悬停可暂停，触屏也能停下来逐个观察。',
      stack: 'WebGL · point sprites'
    },
    {
      id: 'C07', en: 'coco_warp', group: 1, cat: 'bg', title: '随操作加速的透视线',
      use: '给场景切换或高速浏览增加速度感。', tags: ['背景', '透视', '加速'],
      prompt: '让细线从画面深处向四周掠过。滚动或操作时短暂提速，随后回到慢速，中心保留安静的阅读区域。',
      stack: 'Canvas 2D · perspective projection'
    },
    {
      id: 'C14', en: 'light_echo', group: 1, cat: 'particles', title: '光的回声 · 滚动流光粒子',
      use: '随滚动看浪脊化作鲸背、光花落瓣入水，轻点点亮水面的回声。',
      tags: ['WebGL', 'Bloom', '粒子流变', '滚动变形', '路径点亮'],
      prompt: '深墨色展厅里的四幕光场。第一幕是一道卷起的靛蓝海浪，月牙形浪腔上方透出珍珠白，指针划过时浪尖泛金。滚动让浪脊压低成鲸背，再舒展成重瓣光花。最后一瓣落到水上，椭圆涟漪把金色倒影切成细片，点击从触点传出一圈回光。经线、光尘和四幕轮廓连续变形。',
      stack: 'WebGL · Woven Surfaces & Motes · Dual-Scale Bloom · SVG S-Path'
    },
    {
      id: 'C08', en: 'coco_circuit', group: 2, cat: 'data', title: '芯片向外发出电路脉冲',
      use: '讲清一个核心与多个模块的连接关系。', tags: ['关系图', '电路', '点击'],
      prompt: '保持中心芯片和外围标签不动。激活芯片时，让一束光沿各条折线路径向外传递，直到外围节点响应。',
      stack: 'SVG paths · Web Animations API'
    },
    {
      id: 'C09', en: 'coco_burst', group: 2, cat: 'feedback', title: '点击冲击波与短线火花',
      use: '给一次明确的确认操作加上即时反馈。', tags: ['按钮', '点击', '粒子'],
      prompt: '按钮保持原位，每次激活都向外发出一圈冲击波和一簇逐渐减速的短线。连续点击时，上一圈可以自然结束。',
      stack: 'Canvas 2D · requestAnimationFrame'
    },
    {
      id: 'C10', en: 'coco_glass', group: 3, cat: 'hover', title: '深浅双主题玻璃卡',
      use: '在两种底色上比较同一张卡的可读性。', tags: ['玻璃', '主题', '对比度'],
      prompt: '以中性色承托卡片正文，局部透出底色，上边缘留一道窄高光。切换深浅底色时，文字和轮廓始终清晰。',
      stack: 'CSS variables · backdrop-filter'
    },
    {
      id: 'C11', en: 'coco_shimmer', group: 3, cat: 'hover', title: '沿细边巡游的高光',
      use: '从同屏操作中标出一个主要入口。', tags: ['主按钮', '边框', '高光'],
      prompt: '让一小段高光沿细边缓缓巡游，其他边缘保持低对比。中心文字和控件位置不变，减少动态时保留静态描边。',
      stack: 'CSS conic-gradient · animation'
    },
    {
      id: 'C12', en: 'coco_menu', group: 4, cat: 'hover', title: '吸顶导航与虚化大菜单',
      use: '展开多栏导航时把焦点移到可选入口。', tags: ['菜单', '导航', '键盘'],
      prompt: '在滚动区域顶部固定导航。展开菜单时柔化正文，使分类入口清楚可读；点击、键盘都能打开，Escape 收起。',
      stack: 'CSS sticky · backdrop-filter · DOM events'
    },
    {
      id: 'C13', en: 'coco_marquee', group: 4, cat: 'typo', title: '边缘渐隐的双轨标签带',
      use: '在有限宽度里浏览一组同等重要的标签。', tags: ['跑马灯', '标签', '暂停'],
      prompt: '两行标签反向匀速移动，在两侧柔和淡出。拼接处保持间距一致，读者悬停或主动暂停时能停下来阅读。',
      stack: 'CSS mask-image · translateX'
    }
  ]
};

if (typeof module !== 'undefined' && module.exports) module.exports = cocoMotion;
