#!/usr/bin/env node
const catalog = require('../../../../docs/data/coco-motion.js');

const args = process.argv.slice(2);
const flag = args.indexOf('--base');
let base = 'http://localhost:4173/docs/';
if (flag !== -1) {
  base = args[flag + 1];
  if (!base || !/^https?:\/\//.test(base)) {
    console.error('--base 需要完整的 HTTP(S) 预览目录地址');
    process.exit(2);
  }
  args.splice(flag, 2);
}
const page = new URL('motion-lab.html', base.replace(/\/?$/, '/')).href;
const query = args.join(' ').trim().toLowerCase();
const matches = catalog.effects.filter(m =>
  [m.id, m.en, m.title, catalog.groups[m.group], m.use, m.prompt, ...m.tags]
    .some(value => value.toLowerCase().includes(query))
);
console.log(`[动效展台 · 同页预览](${page}#coco)\n`);
if (!matches.length) console.log('没有匹配的动效。去掉关键词可查看完整清单。');
catalog.groups.forEach((group, i) => {
  const items = matches.filter(m => m.group === i);
  if (!items.length) return;
  console.log(`## ${group}`);
  for (const m of items) console.log(`- [${m.id} · ${m.title}](${page}#${m.en})　${m.use}`);
  console.log();
});
