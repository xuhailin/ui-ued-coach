# UI/UED Coach Workspace

This workspace is a lightweight home for a 14-day UI/UED training track aimed at frontend developers.

## Purpose

- Keep the daily coaching plan in one place
- Store practice records and feedback
- Accumulate page analysis notes and design judgment over time

## Content Boundary

This repository contains personal learning material. Company environments, internal services, business table structures, and work troubleshooting belong in the company work-base. Check ownership before adding a card, and remove its generated index entries when moving it out.

## Structure

- `AGENTS.md`: working rules for the coaching thread
- `docs/index.html`: local homepage and GitHub Pages entry
- `docs/motion-lab.html`: creative motion prompt dashboard and module prototype
- `docs/assets/motion-lab.js`: runtime module catalog and preview routing
- `docs/data/coco-motion.js`: shared collection for the project skill and Motion Lab
- `docs/data/motion-modules.json`: earlier prototype data
- `docs/plans/14-day-outline.md`: the 14-day topic map
- `docs/journal/`: daily training notes, submissions, and feedback
- `docs/references/`: design specifications
- `docs/templates/day-note-template.md`: reusable note template
- `scripts/generate_site_index.py`: regenerate the site data after updating day notes or design specifications

## Usage

1. Open the current day note or create a new one from the template.
2. Write the day's goal, exercise output, and review answers.
3. Add coach feedback and next action before moving on.
4. Run `python3 scripts/generate_site_index.py` to refresh the document index.
5. Use `docs/motion-lab.html` for motion prompt experiments when the work shifts from daily notes to interactive prototypes.

## Local Preview

1. Run `python3 -m http.server 4173` from the repository root.
2. Open `http://localhost:4173/docs/`.

## GitHub Pages

This project is already configured to publish directly with GitHub Pages.

Current Pages configuration:

- Published site: <https://xuhailin.github.io/ui-ued-coach/>
- Source branch: `main`
- Source folder: `/docs`
- Site entry: `docs/index.html`
- Deployment workflow: GitHub's automatic `pages-build-deployment`

When local changes are ready to publish:

1. Commit the changed files.
2. Push to `origin/main`.
3. GitHub Pages will automatically run `pages-build-deployment` and publish the latest `/docs` content.

## GitHub Actions

GitHub Actions is enabled for this repository. There is no custom project CI workflow yet under `.github/workflows/`; the only active workflow is GitHub Pages' automatic `pages-build-deployment`.

That means the site deployment is working, but pushes will not run extra checks such as linting, tests, or index validation unless a custom workflow is added later.

## Current Status

- Day 1 has been initialized in `docs/journal/day-01-page-structure.md`.
- Homepage and Markdown viewer are available in `docs/`.

## 动效展台

[动效展台](docs/motion-lab.html#coco) 在同一页展示 13 种可交互的动效。滚动即可观看，卡片内可直接操作和复制提示词。首页「用动效读图」和项目 Skill 的链接会定位到对应的演示。

在本项目的 Codex 会话里输入 `$motion-lab 给我全部动效参考`，或说 `$motion-lab 给我适合解释层级的动效`。也可以在仓库根目录运行：

```sh
node .agents/skills/motion-lab/scripts/list.cjs
node .agents/skills/motion-lab/scripts/list.cjs 层级
```

列表默认链接到上面的 4173 本地预览服务。查看 [专题数据](docs/data/coco-motion.js) 或[项目 Skill](.agents/skills/motion-lab/SKILL.md)。
