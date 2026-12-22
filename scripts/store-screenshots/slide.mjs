import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { tools } from '../../utils/tools.ts';
import { texts } from './texts.mjs';

const root = new URL('../../', import.meta.url);
const file = (path) => readFileSync(new URL(path, root));
const dataUrl = (type, content) => `data:${type};base64,${content.toString('base64')}`;

const font = dataUrl('font/woff2', file('assets/fonts/figtree.woff2'));
const logo = dataUrl('image/svg+xml', file('brand/logo/panoplie-logo-on-light.svg'));

const paper = { background: '#f5f2ec', tile: '#ece6da' };
const tones = {
  seo: { strong: '#6e3f16', background: '#f5e9da', tile: '#eedcc5' },
  accessibility: { strong: '#18533f', background: '#e0f0e8', tile: '#cde5d9' },
  development: { strong: '#2b3a6b', background: '#e5e9f5', tile: '#d4dbef' },
  visual: { strong: '#6b2a66', background: '#f4e6f2', tile: '#ead3e7' },
};
const litTiles = {
  '1,2': '#f5d9b8',
  '3,4': '#d5dbf2',
  '17,4': '#f5d9b8',
  '18,1': '#ecd2e8',
};

const styles = `
  @font-face { font-family: Figtree; src: url(${font}); font-weight: 300 900; }
  * { box-sizing: border-box; }
  body { position: relative; width: 1280px; height: 800px; margin: 0; overflow: hidden; color: #161a22; font-family: Figtree; text-align: center; }
  .mosaic { position: absolute; inset: 0; mask-image: radial-gradient(ellipse 640px 220px at 50% 120px, transparent 72%, #000); }
  .mosaic--share { mask-image: radial-gradient(ellipse 620px 300px at 50% 220px, transparent 72%, #000); }
  .mosaic__tile { position: absolute; width: 56px; height: 56px; border-radius: 12px; opacity: .75; }
  .header { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; height: 240px; }
  .header--overview { height: 290px; }
  .header--share { gap: 0; height: 462px; }
  .logo { height: 46px; }
  .header--share .logo { height: 60px; }
  .badge { display: inline-flex; align-items: center; gap: 9px; height: 40px; padding: 0 18px; border-radius: 20px; background: var(--strong); color: #fff; font-size: 19px; font-weight: 600; }
  .badge__count { padding-left: 9px; border-left: 1.5px solid rgb(255 255 255 / 45%); font-weight: 500; opacity: .88; }
  .title { margin: 0; font-size: 50px; font-weight: 750; line-height: 1.1; letter-spacing: -.03em; white-space: nowrap; }
  .header--share .title { max-width: 880px; margin: 18px 0 20px; font-size: 76px; line-height: 1.05; text-wrap: balance; white-space: normal; }
  .tools { display: flex; justify-content: center; gap: 6px; margin-top: 6px; }
  .tools--all { flex-wrap: wrap; gap: 8px; width: 860px; margin-top: 8px; }
  .tool { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 88px; color: #333945; font-size: 14px; font-weight: 600; white-space: nowrap; }
  .tool--current { color: var(--strong); font-weight: 800; }
  .icon { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 13px; background: #fff; color: var(--strong); }
  .tool--current .icon { background: var(--strong); color: #fff; }
  .tools--all .icon { width: 54px; height: 54px; border-radius: 14px; background: var(--background); }
  .window { position: absolute; top: 240px; left: 70px; width: 1140px; height: 620px; overflow: hidden; border-radius: 18px; background: #fff; box-shadow: 0 0 0 1px rgb(79 44 14 / 14%), 0 24px 60px -12px rgb(40 28 14 / 32%); }
  .header--overview + .window { top: 290px; }
  .header--share + .window { top: 462px; left: 30px; }
  .window__bar { position: relative; height: 44px; background: #e6e0d4; }
  .window__button { position: absolute; top: 15px; width: 14px; height: 14px; border-radius: 50%; }
  .window__address { position: absolute; top: 9px; left: 110px; width: 560px; height: 26px; padding: 9px 18px; border-radius: 13px; background: #fff; }
  .window__url { display: block; width: 130px; height: 8px; border-radius: 4px; background: #c9c0af; }
  .window__page { position: absolute; top: 44px; left: 0; width: 740px; }
  .window__page--full { width: 1140px; }
  .window__panel { position: absolute; top: 44px; left: 740px; width: 400px; box-shadow: -1px 0 #d9d2c4; }
`;

function icon(tool) {
  const { strong, background } = tones[tool.group];
  const svg = renderToStaticMarkup(createElement(tool.icon, { size: 24, strokeWidth: 1.75 }));
  return `<span class="icon" style="--strong: ${strong}; --background: ${background}">${svg}</span>`;
}

function mosaic(color, lit, share) {
  const tiles = [];
  for (let x = 0; x < 21; x += 1) {
    for (let y = 0; y < 13; y += 1) {
      const background = lit[`${x},${y}`] ?? color;
      tiles.push(
        `<i class="mosaic__tile" style="top: ${y * 64 - 28}px; left: ${x * 64 - 28}px; background: ${background}"></i>`,
      );
    }
  }
  return `<div class="mosaic ${share ? 'mosaic--share' : ''}">${tiles.join('')}</div>`;
}

function overviewHeader(title, share) {
  return `<div class="header header--${share ? 'share' : 'overview'}">
    <img class="logo" src="${logo}" />
    <h1 class="title">${title}</h1>
    <div class="tools tools--all">${tools.map(icon).join('')}</div>
  </div>`;
}

function toolHeader(title, current, language, messages) {
  const family = tools.filter((tool) => tool.group === current.group);
  const names = family.map((tool) => {
    const { name, short = name } = messages.tools[tool.id];
    const modifier = tool === current ? 'tool--current' : '';
    return `<span class="tool ${modifier}">${icon(tool)}${short}</span>`;
  });
  return `<div class="header">
    <span class="badge">
      ${messages.home.groups[current.group]}
      <span class="badge__count">${family.length} ${texts[language].tools}</span>
    </span>
    <h1 class="title">${title}</h1>
    <div class="tools">${names.join('')}</div>
  </div>`;
}

// Without a tool, the slide shows them all. Without a panel, the page takes the whole window.
export function slide({ language, messages, title, toolId, page, panel, share = false }) {
  const current = tools.find((tool) => tool.id === toolId);
  const { background, tile, strong = '' } = current ? tones[current.group] : paper;
  const header = current
    ? toolHeader(title, current, language, messages)
    : overviewHeader(title, share);
  const pageClass = panel ? 'window__page' : 'window__page window__page--full';
  return `<!doctype html>
<meta charset="utf-8" />
<style>${styles}</style>
<body style="--strong: ${strong}; background: ${background}">
  ${mosaic(tile, current ? {} : litTiles, share)}
  ${header}
  <div class="window">
    <div class="window__bar">
      <span class="window__button" style="left: 22px; background: #d98a7e"></span>
      <span class="window__button" style="left: 46px; background: #dfbd6f"></span>
      <span class="window__button" style="left: 70px; background: #8fb88a"></span>
      <span class="window__address"><span class="window__url"></span></span>
    </div>
    <img class="${pageClass}" src="${dataUrl('image/png', page)}" />
    ${panel ? `<img class="window__panel" src="${dataUrl('image/png', panel)}" />` : ''}
  </div>
</body>`;
}
