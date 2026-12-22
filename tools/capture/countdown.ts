import type { CaptureSetup } from './messages';
import { addPanel, element, showPageHost } from './page-host';

const styles = `
.panel {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 136px;
  height: 136px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--text) 82%, transparent);
  color: var(--background);
}
.number {
  font-size: 72px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
@media (prefers-reduced-motion: no-preference) {
  .number--tick {
    animation: tick 300ms ease-out;
  }
}
@keyframes tick {
  from {
    opacity: 0;
    transform: scale(1.5);
  }
}
`;

// Clicks go through it: the time is there to open a menu of the page. False when cancelled with Escape.
export function countDown(seconds: number, setup: CaptureSetup): Promise<boolean> {
  return new Promise((resolve) => {
    const { shadow, signal, remove } = showPageHost(
      'inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none;',
      () => resolve(false),
    );
    const panel = addPanel(shadow, setup, styles);
    panel.setAttribute('role', 'status');

    function tick(left: number): void {
      if (signal.aborted) {
        return;
      }
      if (left === 0) {
        remove();
        resolve(true);
        return;
      }
      panel.replaceChildren(element('span', 'number number--tick', String(left)));
      setTimeout(() => tick(left - 1), 1000);
    }
    tick(seconds);
  });
}
