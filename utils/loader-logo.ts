import type { LoaderLogo } from 'shotbrush-core/capture/loader';
import { loaderStrokes, loaderViewBox } from './logo';

const styles = `
.logo {
  background: #1f2430;
}
.track {
  fill: #f4f1ea;
  opacity: 0.16;
}
.stroke {
  fill: none;
}
@media (prefers-reduced-motion: no-preference) {
  .stroke {
    stroke-dasharray: 1 2;
    animation: stem 2s ease-in-out infinite;
  }
  .stroke--bowl {
    animation-name: bowl;
  }
}
@keyframes stem {
  0% {
    stroke-dashoffset: 1.02;
  }
  25%, 65% {
    stroke-dashoffset: 0;
  }
  85%, 100% {
    stroke-dashoffset: -1.02;
  }
}
@keyframes bowl {
  0%, 15% {
    stroke-dashoffset: 1.02;
  }
  50%, 75% {
    stroke-dashoffset: 0;
  }
  100% {
    stroke-dashoffset: -1.02;
  }
}
`;

function svgElement(tag: string, attributes: Record<string, string>): SVGElement {
  const created = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, value);
  }
  return created;
}

function animatedLogo(): SVGElement {
  const logo = svgElement('svg', { viewBox: loaderViewBox });
  for (const { name, shape, line, width, color } of loaderStrokes) {
    const clip = svgElement('clipPath', { id: name });
    clip.append(svgElement('path', { d: shape }));
    const clipped = svgElement('g', { 'clip-path': `url(#${name})` });
    clipped.append(
      svgElement('path', {
        class: `stroke stroke--${name}`,
        d: line,
        pathLength: '1',
        stroke: color,
        'stroke-width': String(width),
      }),
    );
    logo.append(clip, svgElement('path', { class: 'track', d: shape }), clipped);
  }
  return logo;
}

// The logo of Loader.tsx, for the capture in the page: React does not run there.
export const loaderLogo: LoaderLogo = { draw: animatedLogo, styles };
