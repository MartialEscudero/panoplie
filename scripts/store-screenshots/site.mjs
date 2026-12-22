import { texts } from './texts.mjs';

export const siteUrl = 'https://cimes.example/';
export const bookingUrl = `${siteUrl}huts`;

const ink = '#1f2430';
const grey = '#454a55';
const cream = '#f5e9da';
const green = 'linear-gradient(135deg, #9cc7b4, #2f6b56)';
const blue = 'linear-gradient(135deg, #b9c3e6, #4a5a94)';
const wood = 'linear-gradient(135deg, #e3b27c, #8a5526)';

const photo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="530 152 246 226" width="246" height="226">
  <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e3b27c"/><stop offset="1" stop-color="#8a5526"/></linearGradient></defs>
  <path d="M530 152h246v226H530z" fill="url(#a)"/>
  <circle cx="720" cy="208" r="26" fill="#f5e9da" opacity=".85"/>
  <path d="M530 340 620 250l70 70 34-32 52 54v36H530z" fill="#4f2c0e" opacity=".55"/>
</svg>`;

const styles = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; font: 14px system-ui; }
  header, main { padding: 0 44px; }
  header { display: flex; align-items: center; gap: 10px; padding-top: 28px; }
  nav { display: flex; gap: 26px; margin-left: auto; }
  .logo { width: 26px; height: 26px; border-radius: 8px; background: ${wood}; }
  .bar { display: block; margin: 0; overflow: hidden; border-radius: 6px; background: #d9d2c4; color: transparent; font-size: 8px; line-height: 1; text-decoration: none; white-space: nowrap; }
  .hero { display: flex; justify-content: space-between; margin-top: 52px; }
  .hero--booking { margin-top: 44px; }
  .photo { display: block; border-radius: 18px; }
  .button { display: flex; align-items: center; justify-content: center; width: 132px; height: 40px; margin-top: 26px; border: 0; border-radius: 10px; background: #6e3f16; text-decoration: none; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 28px; }
  .card { height: 138px; border-radius: 14px; }
  .form { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 16px; width: 392px; margin-top: 30px; }
  .form .button { margin-top: 8px; }
  .field--wide { grid-column: 1 / -1; }
  .input { width: 100%; height: 40px; margin-top: 9px; padding: 0 12px; border: 1.5px solid #c9c0af; border-radius: 10px; background: #fff; color: ${ink}; font: 500 14px system-ui; }
`;

// The text stays in the page for the tools to read, and shows as a plain bar.
function bar(tag, text, { width, height, top = 0, color, attributes = '' }) {
  const background = color === undefined ? '' : `background: ${color};`;
  return `<${tag} class="bar" ${attributes} style="width: ${width}px; height: ${height}px; margin-top: ${top}px; ${background}">${text}</${tag}>`;
}

function layout(language, main) {
  const { home } = texts[language];
  const links = home.nav.map((name, index) =>
    bar('a', name, { width: 62, height: 11, attributes: `href="/${index}"` }),
  );
  return `<!doctype html>
<html lang="${language}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>${home.title}</title>
    <meta name="description" content="${home.description}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${siteUrl}" />
    <link rel="icon" href="data:," />
    <style>${styles}</style>
  </head>
  <body>
    <header>
      <span class="logo"></span>
      ${bar('span', 'Cimes', { width: 98, height: 13, color: grey })}
      <nav>${links.join('')}</nav>
    </header>
    <main>${main}</main>
  </body>
</html>`;
}

const photoTag = '<img class="photo" src="/photo.svg" alt="" width="224" height="206" />';

function homePage(language) {
  const { home } = texts[language];
  const cards = home.cards.map(([name, text], index) => {
    // The first card skips a level, for the heading map to have something to report.
    const heading = index === 0 ? 'h4' : 'h3';
    return `<article>
      <div class="card" style="background: ${[green, blue, wood][index]}"></div>
      ${bar(heading, name, { width: 116, height: 14, top: 40, color: grey })}
      ${bar('p', text, { width: 170, height: 9, top: 20 })}
    </article>`;
  });
  return layout(
    language,
    `<div class="hero">
      <div>
        ${bar('h1', home.heading, { width: 366, height: 32, top: 34, color: ink })}
        ${bar('p', home.intro[0], { width: 270, height: 11, top: 32 })}
        ${bar('p', home.intro[1], { width: 232, height: 11, top: 12 })}
        <a class="button" href="/0">${bar('span', home.button, { width: 90, height: 9, color: cream })}</a>
      </div>
      ${photoTag}
    </div>
    ${bar('h2', home.section, { width: 230, height: 22, top: 52, color: ink })}
    <div class="cards">${cards.join('')}</div>`,
  );
}

function bookingPage(language) {
  const { booking } = texts[language];
  const { firstName, lastName, email, phone, city } = booking.fields;
  const field = (label, width, name, type, modifier = '') =>
    `<label class="field ${modifier}">
      ${bar('span', label, { width, height: 9, color: grey })}
      <input class="input" id="${name}" name="${name}" type="${type}" autocomplete="${name}" />
    </label>`;
  return layout(
    language,
    `<div class="hero hero--booking">
      <div>
        ${bar('h1', booking.heading, { width: 290, height: 28, color: ink })}
        ${bar('p', booking.intro, { width: 236, height: 11, top: 22 })}
        <form class="form">
          ${field(firstName, 62, 'given-name', 'text')}
          ${field(lastName, 44, 'family-name', 'text')}
          ${field(email, 96, 'email', 'email', 'field--wide')}
          ${field(phone, 78, 'tel', 'tel')}
          ${field(city, 40, 'address-level2', 'text')}
          <button class="button" type="submit">${bar('span', booking.button, { width: 90, height: 9, color: cream })}</button>
        </form>
      </div>
      ${photoTag}
    </div>`,
  );
}

export function siteFile(language, url) {
  if (url.endsWith('.svg')) {
    return { type: 'image/svg+xml', body: photo };
  }
  const page = url === bookingUrl ? bookingPage(language) : homePage(language);
  return { type: 'text/html; charset=utf-8', body: page };
}
