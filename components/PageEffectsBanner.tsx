import { ChevronRight, Layers } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { browser, type Browser } from 'wxt/browser';
import { getActiveTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { syncPageBadge } from '@/utils/page-badge';
import {
  effectItems,
  hasPageEffects,
  readPageEffects,
  removePageEffects,
  type PageEffects,
} from '@/utils/page-effects';
import { onPageEffects, onRemovedFromPage } from '@/utils/page-effects-event';
import type { ToolId } from '@/utils/tools';
import { Icon } from './Icon';
import type { Status } from './StatusText';
import './page-effects-banner.scss';

// The open tool already shows and manages its own effect, so the banner leaves it out.
function withoutTool(effects: PageEffects, toolId: ToolId | undefined): PageEffects {
  return {
    ...effects,
    vision: toolId === 'visionSimulator' ? null : effects.vision,
    spacing: toolId === 'textSpacing' ? [] : effects.spacing,
    stylesDisabled: toolId === 'pageToggles' ? false : effects.stylesDisabled,
    scriptsBlocked: toolId === 'pageToggles' ? false : effects.scriptsBlocked,
    reflowView: toolId === 'reflow' ? false : effects.reflowView,
    grid: toolId === 'ruler' ? false : effects.grid,
    editing: toolId === 'pageEditor' ? false : effects.editing,
  };
}

interface PageEffectsBannerProps {
  currentToolId?: ToolId;
  onOpenTool: (id: ToolId) => void;
  onCleared?: () => void;
}

// Lists what Panoplie applied to the tab, opens the tool of each effect, and removes them all.
export function PageEffectsBanner({
  currentToolId,
  onOpenTool,
  onCleared,
}: PageEffectsBannerProps) {
  const [pageEffects, setPageEffects] = useState<PageEffects | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const reads = useRef(0);
  const statusRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    function read(): void {
      reads.current += 1;
      const current = reads.current;
      getActiveTab()
        .then(readPageEffects)
        .then(
          (result) => {
            if (current !== reads.current) {
              return;
            }
            setPageEffects(result);
            syncPageBadge(result).catch((reason: unknown) =>
              setStatus({
                isError: true,
                message: i18n.t('effects.badge.failed', [errorMessage(reason)]),
              }),
            );
          },
          () => {
            // Pages the extension cannot read, such as browser pages, cannot hold an effect either.
            if (current === reads.current) {
              setPageEffects(null);
            }
          },
        );
    }
    const onUpdated = (_tabId: number, change: { status?: string }, tab: Browser.tabs.Tab) => {
      if (change.status === 'complete' && tab.active) {
        read();
      }
    };
    read();
    const stopListening = onPageEffects(read);
    const stopListeningToPage = onRemovedFromPage(read);
    browser.tabs.onActivated.addListener(read);
    browser.tabs.onUpdated.addListener(onUpdated);
    return () => {
      stopListening();
      stopListeningToPage();
      browser.tabs.onActivated.removeListener(read);
      browser.tabs.onUpdated.removeListener(onUpdated);
    };
  }, []);

  const effects = pageEffects === null ? null : withoutTool(pageEffects, currentToolId);
  const active = effects !== null && hasPageEffects(effects);

  function removeAll(): void {
    if (effects === null || busy) {
      return;
    }
    setBusy(true);
    setStatus(null);
    removePageEffects(effects).then(
      () => {
        setBusy(false);
        setStatus({ isError: false, message: i18n.t('effects.removed') });
        // The banner and its focused button go away: the focus moves to the outcome.
        statusRef.current?.focus();
        onCleared?.();
      },
      (reason: unknown) => {
        setBusy(false);
        setStatus({ isError: true, message: i18n.t('effects.error', [errorMessage(reason)]) });
      },
    );
  }

  return (
    <div className="page-effects">
      {active && (
        <section className="page-effects__banner" aria-labelledby="page-effects-title">
          <h2 id="page-effects-title" className="page-effects__title">
            <Icon icon={Layers} small />
            {i18n.t('effects.title')}
          </h2>
          <ul className="page-effects__list">
            {effectItems(effects).map((item) => (
              <li key={item.key}>
                <button
                  className="page-effects__item"
                  type="button"
                  aria-label={i18n.t('effects.manage', [item.label])}
                  onClick={() => onOpenTool(item.toolId)}
                >
                  {item.label}
                  <Icon icon={ChevronRight} small />
                </button>
              </li>
            ))}
          </ul>
          {effects.scriptsBlocked && (
            <p className="page-effects__note">{i18n.t('effects.reload')}</p>
          )}
          <button className="button" type="button" disabled={busy} onClick={removeAll}>
            {i18n.t('effects.removeAll')}
          </button>
        </section>
      )}
      <p
        className={
          status === null
            ? 'visually-hidden'
            : status.isError
              ? 'page-effects__status page-effects__status--error'
              : 'page-effects__status'
        }
        role="status"
        ref={statusRef}
        tabIndex={-1}
      >
        {status?.message}
      </p>
    </div>
  );
}
