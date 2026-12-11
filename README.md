# 视觉提示词图录

这里收藏值得反复看的视觉效果，以及描写它们的提示词，尤其偏爱可以亲手拨动、随滚动变形的粒子作品。看到喜欢的一幕，可以先玩一遍，再读提示词，看哪句话说出了它的形状、动作和节奏。

[浏览线上图录](https://xuhailin.github.io/ui-ued-coach/)

## 从《光的回声》开始

向下滚动，初潮的浪脊压低成鲸背，进入「潜游」。鲸身舒展成「花信」的重瓣光花，最后一瓣落入「余晖」的水面，金色倒影被涟漪切开。试着在浪尖划过，再在水面轻点一次。两处都在回应指尖，光的走向却各有不同。

可用侧边节点回看任意一幕。右上角「提示词」复制的是整部作品的四幕描述。[本地体验《光的回声》](http://localhost:4173/docs/light-echo.html)

## 挑一个效果玩

| 入口（本地预览） | 可以试什么 | 提示词与参考 |
| --- | --- | --- |
| [动效展台](http://localhost:4173/docs/motion-lab.html#coco) | 在同一页操作三维粒子变形、点击冲击波、路径点亮等小样 | 展开卡片的「提示词与实现」，可单独复制这个效果的提示词 |
| [粒子实验室](http://localhost:4173/docs/particle-lab.html) | 在丝绸流场里拨出旋涡，给黏菌画食物，改写粒子间的吸引力，让三维形态重组，或用声音驱动星云 | 五种模式各有独立链接和可调参数，目前还没有按模式复制提示词的入口 |
| [灵感首页](http://localhost:4173/docs/) | 按分类翻阅网站、应用和作品集，回看收藏它们的理由 | [风格图谱](http://localhost:4173/docs/style-atlas.html)、[色卡](http://localhost:4173/docs/color-palettes.html)和[字体预览](http://localhost:4173/docs/fonts.html)可用来对照画面的构图、配色和用字 |

如果喜欢《光的回声》里的光丝，可以接着玩[丝绸流场](http://localhost:4173/docs/particle-lab.html#silk)，看光丝如何跟随手势卷起。如果喜欢浪与鲸之间的连续变化，可以打开 [3D 形态变形](http://localhost:4173/docs/particle-lab.html#morph3d)，观察另一种散开再重组的节奏。

## 本地预览与检索

在仓库根目录启动静态服务，即可打开上面的本地预览链接。

```sh
python3 -m http.server 4173
```

在 Codex 里可以说 `$motion-lab 给我适合表现形态变化的动效`。也可以在仓库根目录按关键词检索动效展台，结果会给出直达小样的链接。

```sh
node .agents/skills/motion-lab/scripts/list.cjs 粒子
```

展台与检索脚本共用[专题目录](docs/data/coco-motion.js)。仓库沿用早期名称 `ui-ued-coach`，最初的 [14 天 UI/UED 学习计划](docs/plans/14-day-outline.md)与[练习手记](docs/journal/)也保存在这里。
