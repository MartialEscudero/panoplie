import { svgIcon } from '@/utils/svg-icon';
import { captureModes, type CaptureMode, type CaptureSetup } from './messages';
import { addPanel, element, showPageHost } from './page-host';

export interface CaptureChoice {
  mode: CaptureMode;
  seconds: number;
}

const icons: Record<CaptureMode | 'close', string[]> = {
  visible: [
    'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
    'M10 4v4',
    'M2 8h20',
    'M6 4v4',
  ],
  zone: [
    'M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033z',
    'M5 3a2 2 0 0 0-2 2',
    'M19 3a2 2 0 0 1 2 2',
    'M5 21a2 2 0 0 1-2-2',
    'M9 3h1',
    'M9 21h2',
    'M14 3h1',
    'M3 9v1',
    'M21 9v2',
    'M3 14v1',
  ],
  page: [
    'M15 12h-5',
    'M15 8h-5',
    'M19 17V5a2 2 0 0 0-2-2H4',
    'M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3',
  ],
  close: ['M18 6 6 18', 'm6 6 12 12'],
};

const styles = `
.panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
}
.mode {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 14px;
  font-weight: 600;
}
.line {
  align-self: stretch;
  width: 1px;
  margin: 6px 2px;
  background: var(--border);
}
.delay {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0;
  padding: 0;
  border: 0;
}
.delay__legend {
  float: left;
  padding: 0 8px 0 6px;
  color: var(--muted);
}
.delay__option {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-width: 44px;
  height: 36px;
  padding: 0 10px;
  border-radius: 9px;
  color: var(--muted);
  cursor: pointer;
}
.delay__option:hover {
  background: var(--hover);
}
.delay__option:has(:checked) {
  background: var(--text);
  color: var(--background);
  font-weight: 600;
}
.delay__option:has(:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.delay__input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
}
`;

// Resolves with what to capture, or null when the menu is closed.
export function chooseCapture(setup: CaptureSetup): Promise<CaptureChoice | null> {
  const { texts } = setup;
  return new Promise((resolve) => {
    const focused = document.activeElement;
    let seconds = 0;

    function finish(choice: CaptureChoice | null): void {
      if (focused instanceof HTMLElement) {
        focused.focus({ preventScroll: true });
      }
      resolve(choice);
    }

    const { host, shadow, remove } = showPageHost(
      'bottom: 24px; left: 50%; width: max-content; max-width: calc(100% - 32px); transform: translateX(-50%);',
      () => finish(null),
    );
    const panel = addPanel(shadow, setup, styles);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', texts.menu);

    const modes = captureModes.map((mode) => {
      const button = element('button', 'button mode', texts.modes[mode]);
      button.prepend(svgIcon('icon', icons[mode]));
      button.addEventListener('click', () => {
        remove();
        finish({ mode, seconds });
      });
      return button;
    });

    const delay = element('fieldset', 'delay');
    delay.append(element('legend', 'delay__legend', texts.delay));
    for (const option of texts.delays) {
      const label = element('label', 'delay__option', option.label);
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'delay';
      input.className = 'delay__input';
      input.checked = option.seconds === seconds;
      input.addEventListener('change', () => {
        seconds = option.seconds;
      });
      label.append(input);
      delay.append(label);
    }

    const close = element('button', 'button close');
    close.setAttribute('aria-label', texts.close);
    close.title = texts.close;
    close.append(svgIcon('icon', icons.close));
    close.addEventListener('click', () => {
      remove();
      finish(null);
    });

    // The shortcuts of the page must not answer to the keys pressed in the menu.
    host.addEventListener('keydown', (event) => event.stopPropagation());
    panel.append(...modes, element('span', 'line'), delay, element('span', 'line'), close);
    modes[0]?.focus({ preventScroll: true });
  });
}
