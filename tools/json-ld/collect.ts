export interface RawJsonLd {
  url: string;
  sources: string[];
}

// Injected into the page: no imports and no outer variables.
export function collectJsonLd(): RawJsonLd {
  return {
    url: location.href,
    sources: Array.from(document.querySelectorAll('script[type="application/ld+json" i]')).map(
      (script) => script.textContent ?? '',
    ),
  };
}
