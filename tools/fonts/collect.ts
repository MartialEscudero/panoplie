export interface RawFontUsage {
  stack: string;
  elements: number;
  sizes: number[];
  weights: string[];
}

export interface RawFontFace {
  family: string;
  weight: string;
  style: string;
  status: string;
}

export interface RawFontFile {
  url: string;
  size: number;
}

export interface RawFonts {
  usages: RawFontUsage[];
  faces: RawFontFace[];
  files: RawFontFile[];
}

// Injected into the page: no imports and no outer variables.
export function collectFonts(): RawFonts {
  const usages = new Map<string, { elements: number; sizes: Set<number>; weights: Set<string> }>();
  const seen = new Set<Element>();
  const walker = document.createTreeWalker(
    document.body ?? document.documentElement,
    NodeFilter.SHOW_TEXT,
  );
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const element = node.parentElement;
    if (
      element === null ||
      seen.has(element) ||
      (node.textContent ?? '').trim() === '' ||
      element.closest('script, style, noscript, template') !== null
    ) {
      continue;
    }
    seen.add(element);
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (rect.width === 0 || rect.height === 0 || style.visibility === 'hidden') {
      continue;
    }
    const usage = usages.get(style.fontFamily) ?? {
      elements: 0,
      sizes: new Set<number>(),
      weights: new Set<string>(),
    };
    usage.elements += 1;
    usage.sizes.add(Math.round(parseFloat(style.fontSize) * 10) / 10);
    usage.weights.add(style.fontWeight);
    usages.set(style.fontFamily, usage);
  }
  const faces = new Map<string, RawFontFace>();
  document.fonts.forEach((face) => {
    const family = face.family.replace(/^["']|["']$/g, '');
    faces.set(`${family}|${face.weight}|${face.style}|${face.status}`, {
      family,
      weight: face.weight,
      style: face.style,
      status: face.status,
    });
  });
  const files = (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
    .filter((entry) => /\.(woff2?|ttf|otf|eot)([?#]|$)/i.test(entry.name))
    .map((entry) => ({ url: entry.name, size: entry.transferSize || entry.encodedBodySize }));
  return {
    usages: [...usages].map(([stack, usage]) => ({
      stack,
      elements: usage.elements,
      sizes: [...usage.sizes].sort((a, b) => a - b),
      weights: [...usage.weights].sort(),
    })),
    faces: [...faces.values()],
    files,
  };
}
