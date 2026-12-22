import { driver, type Driver, type DriveStep, type PopoverDOM } from 'driver.js';
import { isSidePanelSupported } from '@/utils/display-mode';
import { i18n } from '@/utils/i18n';
import { svgIcon } from '@/utils/svg-icon';
import type { ToolId } from '@/utils/tools';
import { toolButtonId } from './HomeScreen';
import 'driver.js/dist/driver.css';
import './tour.scss';

// The list is the home too, with the group of the tool to open.
export type TourScreen = 'home' | 'list' | 'tool';

// It works on any page, asks for no permission and shows its results in the page.
export const tourTool: ToolId = 'headingMap';

const scanError = '.page-scan-status--error';

type StepId =
  | 'search'
  | 'tool'
  | 'result'
  | 'highlight'
  | 'rescan'
  | 'menu'
  | 'favorite'
  | 'report'
  | 'settings'
  | 'display'
  | 'end';

interface TourStep extends DriveStep {
  screen: TourScreen;
}

function step(
  screen: TourScreen,
  id: StepId,
  align: 'start' | 'end',
  options: DriveStep = {},
): TourStep {
  return {
    screen,
    element: `[data-tour="${id}"]`,
    ...options,
    popover: {
      title: i18n.t(`tour.${id}.title`),
      description: i18n.t(`tour.${id}.text`),
      align,
      ...options.popover,
    },
  };
}

// The cross of Lucide, as in the rest of the app: Driver.js writes a multiplication sign.
function closeIcon(): SVGSVGElement {
  const icon = svgIcon('icon icon--small', ['M18 6 6 18', 'm6 6 12 12']);
  icon.setAttribute('stroke-width', '1.75');
  return icon;
}

function stylePopover({ wrapper, closeButton, previousButton, nextButton }: PopoverDOM): void {
  wrapper.setAttribute('aria-modal', 'true');
  // Without the button class of Driver.js, which resets every style of ours.
  closeButton.className = 'button button--icon button--quiet driver-popover-close-btn';
  closeButton.replaceChildren(closeIcon());
  previousButton.className = 'button driver-popover-prev-btn';
  nextButton.className = 'button button--primary driver-popover-next-btn';
}

// Driver.js marks each target as a button that opens a dialog, even a plain block.
function removeDriverAria(element?: Element): void {
  if (element?.getAttribute('aria-controls') === 'driver-popover-content') {
    for (const name of ['aria-haspopup', 'aria-expanded', 'aria-controls']) {
      element.removeAttribute(name);
    }
  }
}

function tourSteps(tour: () => Driver): TourStep[] {
  return [
    {
      screen: 'home',
      popover: {
        title: i18n.t('tour.intro.title'),
        description: i18n.t('tour.intro.text'),
        nextBtnText: i18n.t('tour.start'),
        prevBtnText: i18n.t('tour.skip'),
        showButtons: ['next', 'previous'],
        disableButtons: [],
        onPrevClick: () => tour().destroy(),
      },
    },
    step('home', 'search', 'start'),
    step('list', 'tool', 'start', {
      element: `#${toolButtonId(tourTool)}`,
      popover: { nextBtnText: i18n.t('tour.openTool') },
    }),
    step('tool', 'result', 'start', {
      element: `[data-tour="result"], ${scanError}`,
      waitForElement: 5000,
      // The first opening is often on a store or a browser page, which no extension can read.
      onHighlightStarted: (element) => {
        if (element?.matches(scanError)) {
          tour().updatePopover({
            title: i18n.t('tour.protected.title'),
            description: i18n.t('tour.protected.text'),
          });
        }
      },
    }),
    step('tool', 'highlight', 'start', {
      element: '.switch:has(#heading-map-highlight)',
      skipMissingElement: true,
      disableActiveInteraction: false,
      popover: {
        // A modal popover would hide from screen readers the switch to try.
        onPopoverRender: (popover) => {
          stylePopover(popover);
          popover.wrapper.removeAttribute('aria-modal');
        },
      },
    }),
    step('tool', 'rescan', 'end'),
    step('tool', 'menu', 'end'),
    step('home', 'favorite', 'end'),
    step('home', 'report', 'end'),
    step('home', 'settings', 'end'),
    ...(isSidePanelSupported() ? [step('home', 'display', 'end')] : []),
    step('home', 'end', 'end'),
  ];
}

// The button that starts the tour, or the title when it is left inside a tool.
function focusAfterTour(): void {
  const target =
    document.querySelector<HTMLElement>('[data-tour="end"]') ??
    document.querySelector<HTMLElement>('h1');
  target?.focus();
}

// Starts on the home and returns the function that ends the tour.
export function startTour(showScreen: (screen: TourScreen) => void): () => void {
  const steps = tourSteps(() => tour);
  const tour = driver({
    steps,
    animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    duration: 200,
    overlayOpacity: 0.6,
    overlayClickBehavior: 'none',
    disableActiveInteraction: true,
    stagePadding: 4,
    stageRadius: 12,
    popoverClass: 'tour',
    showProgress: true,
    progressText: '{{current}} / {{total}}',
    nextBtnText: i18n.t('tour.next'),
    prevBtnText: i18n.t('tour.previous'),
    doneBtnText: i18n.t('tour.done'),
    closeBtnLabel: i18n.t('tour.close'),
    onPopoverRender: stylePopover,
    onHighlighted: removeDriverAria,
    onNextClick: () => {
      openScreenOf(1);
      tour.moveNext();
    },
    onPrevClick: () => {
      openScreenOf(-1);
      tour.movePrevious();
    },
    onDestroyed: () => {
      window.removeEventListener('keydown', closeOnEscape, true);
      window.removeEventListener('keyup', ignoreEscapeRelease, true);
      // After Driver.js, which gives the focus back to an element that may be gone.
      queueMicrotask(focusAfterTour);
    },
  });

  function openScreenOf(offset: number): void {
    const index = tour.getActiveIndex() ?? 0;
    const next = steps[index + offset];
    if (next && next.screen !== steps[index]?.screen) {
      showScreen(next.screen);
    }
  }

  // Escape would close the whole popup of the extension, not only the tour.
  function closeOnEscape(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      tour.destroy();
    }
  }

  // Driver.js ends the tour on the release: it can come from the Escape that closed the setup before.
  function ignoreEscapeRelease(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
    }
  }

  window.addEventListener('keydown', closeOnEscape, true);
  window.addEventListener('keyup', ignoreEscapeRelease, true);
  tour.drive();
  return tour.destroy;
}
