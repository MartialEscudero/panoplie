import { loaderStrokes, loaderViewBox } from '@/utils/logo';
import type { CaptureSetup } from './messages';
import { addPanel, element, showPageHost } from './page-host';

// The height kept for the loader at the bottom of the window: the next screen of the capture covers it.
export const loaderSpace = 96;

const styles = `
.panel {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 52px;
  padding: 0 8px 0 10px;
  box-shadow: 0 2px 10px rgb(0 0 0 / 30%);
  white-space: nowrap;
}
.logo {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 7px;
  background: #1f2430;
}
.track {
  fill: #f4f1ea;
  opacity: 0.16;
}
.stroke {
  fill: none;
}
.percent {
  min-width: 44px;
  color: var(--muted);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.cancel {
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--muted);
  font-size: 13px;
  font-weight: 600;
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

export interface CaptureLoader {
  signal: AbortSignal;
  show: (progress: number) => void;
  hide: () => Promise<void>;
  remove: () => void;
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function svgElement(tag: string, attributes: Record<string, string>): SVGElement {
  const created = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, value);
  }
  return created;
}

function animatedLogo(): SVGElement {
  const logo = svgElement('svg', { class: 'logo', viewBox: loaderViewBox, 'aria-hidden': 'true' });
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

export function showLoader(setup: CaptureSetup): CaptureLoader {
  const { texts } = setup;
  const cancelled = new AbortController();
  const { host, shadow, remove } = showPageHost(
    'bottom: 20px; left: 50%; width: max-content; max-width: calc(100% - 16px); transform: translateX(-50%); visibility: hidden;',
    () => cancelled.abort(),
  );
  const panel = addPanel(shadow, setup, styles);
  const text = element('span', 'text');
  text.setAttribute('role', 'status');
  const percent = element('span', 'percent');
  const cancel = element('button', 'button cancel', texts.cancel);
  cancel.addEventListener('click', () => {
    remove();
    cancelled.abort();
  });
  panel.append(animatedLogo(), text, percent, cancel);

  return {
    signal: cancelled.signal,
    show(progress) {
      host.style.visibility = 'visible';
      text.textContent = texts.loading;
      percent.textContent = `${Math.min(99, Math.round(progress * 100))} %`;
    },
    // Two frames: the browser captures what it has already painted.
    async hide() {
      if (host.style.visibility !== 'hidden') {
        host.style.visibility = 'hidden';
        await nextFrame();
        await nextFrame();
      }
    },
    remove,
  };
}
