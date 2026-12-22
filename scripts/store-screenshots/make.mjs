import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { editorTools } from '../../tools/image-editor/tools.ts';
import { Chrome } from './chrome.mjs';
import { prepareExtension } from './extension.mjs';
import { bookingUrl, siteFile, siteUrl } from './site.mjs';
import { slide } from './slide.mjs';
import { texts } from './texts.mjs';

const root = new URL('../../', import.meta.url);
const favorites = [
  'seo',
  'headingMap',
  'contrast',
  'capture',
  'colorPicker',
  'ruler',
  'performance',
  'fonts',
];

async function openSite(chrome, language) {
  const site = await chrome.open();
  // The site does not exist: its pages are answered here, without any network.
  chrome.onMessage(({ method, params, sessionId }) => {
    if (method === 'Fetch.requestPaused' && sessionId === site.sessionId) {
      const { type, body } = siteFile(language, params.request.url);
      void site.send('Fetch.fulfillRequest', {
        requestId: params.requestId,
        responseCode: 200,
        responseHeaders: [{ name: 'content-type', value: type }],
        body: Buffer.from(body).toString('base64'),
      });
    }
  });
  await site.send('Fetch.enable', { patterns: [{ urlPattern: `${siteUrl}*` }] });
  return site;
}

async function visit(site, url, width, height) {
  await site.resize(width, height);
  await site.send('Page.navigate', { url });
  await site.waitFor('.photo');
  await site.settle();
}

async function openTool(panel, id) {
  // The home shows one family of tools at a time.
  await panel.run(async (toolId) => {
    for (const group of document.querySelectorAll('[name=home-group]')) {
      group.click();
      await new Promise((resolve) => setTimeout(resolve, 80));
      const button = document.getElementById(`home-tool-${toolId}`);
      if (button) {
        button.click();
        return;
      }
    }
    throw new Error(`The tool ${toolId} is not on the home.`);
  }, id);
  await panel.settle();
}

async function clickButton(tab, text) {
  await tab.run((start) => {
    const button = [...document.querySelectorAll('main button')].find((element) =>
      element.innerText.trim().startsWith(start),
    );
    if (!button) {
      throw new Error(`No button starts with "${start}".`);
    }
    button.click();
  }, text);
  await tab.settle();
}

async function goHome(panel) {
  await panel.run(() => document.querySelector('.screen-header button').click());
  await panel.waitFor('[name=home-group]');
}

function boxOf(tab, selector) {
  return tab.run((value) => {
    const { x, y, width, height } = document.querySelector(value).getBoundingClientRect();
    return { x, y, width, height };
  }, selector);
}

async function annotate(chrome, extensionId, site, booking, folder) {
  await site.resize(860, 505);
  await site.settle();
  const image = join(folder, `${booking.fileName}.png`);
  await writeFile(image, await site.screenshot());
  const email = await boxOf(site, '#email');
  const phone = await boxOf(site, '#tel');
  const button = await boxOf(site, '.form .button');
  const photo = await boxOf(site, '.photo');

  const editor = await chrome.open(`chrome-extension://${extensionId}/editor.html`);
  await editor.resize(1140, 600);
  await editor.activate();
  await editor.waitFor('input[type=file]');
  const { result } = await editor.send('Runtime.evaluate', {
    expression: 'document.querySelector("input[type=file]")',
  });
  await editor.send('DOM.setFileInputFiles', { files: [image], objectId: result.objectId });
  await editor.waitFor('.editor-stage__shapes');
  await editor.settle();

  const stage = await boxOf(editor, '.editor-stage__shapes');
  const scale = stage.width / 860;
  const at = (x, y) => ({ x: stage.x + x * scale, y: stage.y + y * scale });
  const choose = async (toolId) => {
    await editor.run(
      (position) => {
        document.querySelectorAll('[name=editor-tool]')[position].click();
      },
      editorTools.findIndex(({ id }) => id === toolId),
    );
    await wait(120);
  };
  const drag = async (from, to) => {
    await editor.mouse('Pressed', from);
    await editor.mouse('Moved', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
    await editor.mouse('Moved', to);
    await editor.mouse('Released', to);
    await wait(150);
  };
  const write = async (point, text) => {
    await choose('text');
    await editor.click(point);
    await wait(200);
    await editor.send('Input.insertText', { text });
    for (const type of ['keyDown', 'keyUp']) {
      await editor.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape' });
    }
    await wait(150);
  };

  await choose('blur');
  await drag(at(email.x + 6, email.y + 7), at(email.x + 215, email.y + 33));
  await drag(at(phone.x + 6, phone.y + 7), at(phone.x + 150, phone.y + 33));
  await choose('rect');
  await drag(
    at(photo.x - 9, photo.y - 9),
    at(photo.x + photo.width + 9, photo.y + photo.height + 9),
  );
  await choose('arrow');
  await drag(at(button.x + 232, button.y + 20), at(button.x + 146, button.y + 20));
  await write(at(button.x + 242, button.y + 6), booking.buttonNote);
  await write(at(photo.x + 42, photo.y + photo.height + 22), booking.photoNote);
  await choose('step');
  await editor.click(at(photo.x - 9, photo.y - 9));
  await editor.click(at(button.x - 4, button.y - 2));
  await choose('arrow');
  await editor.run(() => document.activeElement.blur());
  await editor.settle();
  return editor.screenshot();
}

async function capture(chrome, extensionId, language, messages, folder) {
  const site = await openSite(chrome, language);
  await visit(site, siteUrl, 740, 560);
  const homePage = await site.screenshot();

  const panel = await chrome.open(`chrome-extension://${extensionId}/sidepanel.html`);
  await panel.resize(400, 560);
  await panel.waitFor('button');
  await panel.run((settings) => chrome.storage.sync.set(settings), {
    welcomeDone: true,
    language,
    favorites,
  });
  await panel.send('Page.reload');
  // The panel reads the tab in front.
  await site.activate();
  await panel.waitFor('[name=home-group]');
  await panel.settle();
  const slides = [{ name: '1-overview', page: homePage, panel: await panel.screenshot() }];

  await openTool(panel, 'seo');
  slides.push({ name: '2-seo', toolId: 'seo', page: homePage, panel: await panel.screenshot() });
  await goHome(panel);

  await openTool(panel, 'headingMap');
  await panel.run(() => document.querySelector('main [role=switch]').click());
  await panel.settle();
  slides.push({
    name: '3-accessibility',
    toolId: 'headingMap',
    page: await site.screenshot(),
    panel: await panel.screenshot(),
  });
  await goHome(panel);

  // Taller than the slide shows, to leave out the help bar of the ruler.
  await site.resize(740, 660);
  await openTool(panel, 'ruler');
  await clickButton(panel, messages.ruler.measure.start);
  await site.click({ x: 200, y: 150 });
  await site.mouse('Moved', { x: 604, y: 204 });
  await wait(300);
  const ruler = {
    name: '6-visual',
    toolId: 'ruler',
    page: await site.screenshot(),
    panel: await panel.screenshot(),
  };
  await goHome(panel);

  await visit(site, bookingUrl, 740, 560);
  await openTool(panel, 'formFiller');
  await clickButton(panel, messages.formFiller.fillAll.split(' (')[0]);
  const form = {
    name: '5-development',
    toolId: 'formFiller',
    page: await site.screenshot(),
    panel: await panel.screenshot(),
  };

  const { booking } = texts[language];
  const editor = await annotate(chrome, extensionId, site, booking, folder);
  slides.push({ name: '4-image-editor', toolId: 'imageEditor', page: editor }, form, ruler);
  return slides;
}

async function draw(canvas, path, content) {
  const [width, height] = content.share ? [1200, 630] : [1280, 800];
  await canvas.resize(width, height, 1);
  await canvas.run(async (html) => {
    document.open();
    document.write(html);
    document.close();
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  }, slide(content));
  await wait(200);
  await writeFile(path, await canvas.screenshot());
}

async function make(language) {
  const folder = await mkdtemp(join(tmpdir(), 'panoplie-screenshots-'));
  let chrome = null;
  try {
    const extension = join(folder, 'extension');
    await prepareExtension(extension);
    chrome = new Chrome(join(folder, 'profile'));
    const messages = JSON.parse(await readFile(new URL(`locales/${language}.json`, root), 'utf8'));
    const extensionId = await chrome.loadExtension(extension);
    const slides = await capture(chrome, extensionId, language, messages, folder);

    const output = new URL(`store/screenshots/${language}/`, root);
    await mkdir(output, { recursive: true });
    const canvas = await chrome.open();
    for (const [index, { name, ...content }] of slides.entries()) {
      const title = texts[language].titles[index];
      await draw(canvas, new URL(`${name}.png`, output), { language, messages, title, ...content });
    }
    // The first slide again, in the size of a link card, for the website.
    const share = { language, messages, title: texts[language].titles[0], share: true };
    await draw(canvas, new URL(`website/public/og/${language}.png`, root), {
      ...slides[0],
      ...share,
    });
  } finally {
    await chrome?.close();
    await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

const asked = process.argv.slice(2);
const unknown = asked.filter((language) => !(language in texts));
if (unknown.length > 0) {
  throw new Error(`Unknown language: ${unknown.join(', ')}.`);
}
const languages = asked.length > 0 ? asked : Object.keys(texts);
const results = await Promise.allSettled(languages.map(make));
for (const [index, { reason }] of results.entries()) {
  if (reason !== undefined) {
    console.error(`${languages[index]}:`, reason);
    process.exitCode = 1;
  }
}
