import type { Rgba } from '../../utils/color';

export const textSelector = 'body *';
export const textLimit = 3000;

// An element behind a text: its background color, then the opacity applied to it and to its content.
export interface Layer {
  color: Rgba;
  opacity: number;
}

export interface RawText {
  domIndex: number;
  text: string;
  color: Rgba;
  layers: Layer[];
  image: boolean;
  fontSize: number;
  fontWeight: number;
}

export interface RawContrast {
  lang: string;
  texts: RawText[];
  truncated: boolean;
}

// Injected into the page: no imports and no outer variables.
export function collectContrast(selector: string, limit: number): RawContrast {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('The canvas 2D context is not available to read colors.');
  }
  const colors = new Map<string, Rgba>();
  // Painting the color reads any CSS color syntax (oklch, color-mix...) as sRGB.
  const toRgba = (value: string): Rgba => {
    const known = colors.get(value);
    if (known) {
      return known;
    }
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data;
    const rgba: Rgba = [red, green, blue, alpha / 255];
    colors.set(value, rgba);
    return rgba;
  };

  type Background = Pick<RawText, 'layers' | 'image'>;
  const backgrounds = new Map<Element, Background>();
  const backgroundOf = (element: Element, style = getComputedStyle(element)): Background => {
    const known = backgrounds.get(element);
    if (known) {
      return known;
    }
    const own = { color: toRgba(style.backgroundColor), opacity: Number(style.opacity) };
    const image = style.backgroundImage !== 'none';
    const parent = element.parentElement
      ? backgroundOf(element.parentElement)
      : { layers: [], image: false };
    // An opaque color hides what is behind it, unless an opacity lets it show through.
    const hidesRest =
      own.color[3] === 1 && [own, ...parent.layers].every((layer) => layer.opacity === 1);
    const result: Background = hidesRest
      ? { layers: [own], image }
      : {
          layers: own.color[3] > 0 || own.opacity < 1 ? [own, ...parent.layers] : parent.layers,
          image: image || parent.image,
        };
    backgrounds.set(element, result);
    return result;
  };

  const texts: RawText[] = [];
  let truncated = false;
  const elements = document.querySelectorAll(selector);
  for (let domIndex = 0; domIndex < elements.length; domIndex += 1) {
    const element = elements[domIndex];
    if (!element) {
      continue;
    }
    let text = '';
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += ` ${node.textContent ?? ''}`;
      }
    }
    text = text.replace(/\s+/g, ' ').trim();
    // WCAG exempts disabled controls from contrast requirements.
    if (
      text === '' ||
      element.closest(
        'script, style, noscript, template, svg, :disabled, [aria-disabled="true"]',
      ) ||
      !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    ) {
      continue;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      continue;
    }
    if (texts.length >= limit) {
      truncated = true;
      break;
    }
    const style = getComputedStyle(element);
    texts.push({
      domIndex,
      text: text.slice(0, 80),
      color: toRgba(style.color),
      ...backgroundOf(element, style),
      fontSize: Number.parseFloat(style.fontSize),
      fontWeight: Number.parseInt(style.fontWeight, 10),
    });
  }
  return { lang: document.documentElement.lang, texts, truncated };
}
