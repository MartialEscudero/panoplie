import { Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { IssueGuides } from '@/components/IssueGuides';
import { Loader } from '@/components/Loader';
import { PageScanStatus } from '@/components/PageScanStatus';
import type { ToolViewProps } from '@/components/ToolScreen';
import { VerdictBanner } from '@/components/VerdictBanner';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { clippingSelector, readAppliedSpacing, type ClippedText } from './collect';
import { guidesFor } from './guides';
import {
  findClippedText,
  isSpacingProperty,
  setSpacing,
  spacingProperties,
  type SpacingProperty,
} from './spacing';
import '@/components/result-list.scss';
import './text-spacing-tool.scss';

const overlayPortName = 'panoplie-spacing-overlay';

type Check =
  { status: 'idle' } | { status: 'checking' } | { status: 'ready'; clipped: ClippedText[] };

export function TextSpacingTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(readAppliedSpacing, [[...spacingProperties]]);
  const tabId = scan.status === 'ready' ? scan.tabId : null;
  const [applied, setApplied] = useState<SpacingProperty[] | null>(null);
  const [check, setCheck] = useState<Check>({ status: 'checking' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const initial = useMemo(
    () => (scan.status === 'ready' ? scan.data.filter(isSpacingProperty) : []),
    [scan],
  );
  const current = applied ?? initial;
  const shown: Check = current.length === 0 ? { status: 'idle' } : check;
  // The first check takes the spacing off and puts it back: a change during it would be undone.
  const locked = busy || (applied === null && initial.length > 0 && check.status === 'checking');
  const clipped = useMemo(
    () => (current.length > 0 && check.status === 'ready' ? check.clipped : []),
    [current, check],
  );
  const boxes = useMemo(
    () =>
      clipped.map((item) => ({
        domIndex: item.domIndex,
        label: item.description,
        issue: true,
        selected: item.domIndex === selected,
      })),
    [clipped, selected],
  );
  const overlay = useElementOverlay(tabId, clippingSelector, overlayPortName, boxes, (detail) =>
    i18n.t('textSpacing.overlayError', [detail]),
  );

  // The spacing changes the page, so one change or check runs at a time.
  function run(task: () => Promise<ClippedText[] | null>, rollback: () => void): void {
    setBusy(true);
    setError(null);
    task().then(
      (result) => {
        setBusy(false);
        setCheck(result === null ? { status: 'idle' } : { status: 'ready', clipped: result });
      },
      (reason: unknown) => {
        setBusy(false);
        setCheck({ status: 'idle' });
        rollback();
        setError(i18n.t('textSpacing.error', [errorMessage(reason)]));
      },
    );
  }

  useEffect(() => {
    if (tabId === null || initial.length === 0) {
      return;
    }
    let active = true;
    findClippedText(tabId, initial).then(
      (result) => {
        if (active) {
          setCheck({ status: 'ready', clipped: result });
        }
      },
      (reason: unknown) => {
        if (active) {
          setCheck({ status: 'idle' });
          setError(i18n.t('textSpacing.error', [errorMessage(reason)]));
        }
      },
    );
    return () => {
      active = false;
    };
  }, [tabId, initial]);

  if (scan.status !== 'ready' || tabId === null) {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const pageTab = tabId;

  function change(properties: SpacingProperty[]): void {
    if (locked) {
      return;
    }
    const previous = current;
    setSelected(null);
    setApplied(properties);
    setCheck(properties.length === 0 ? { status: 'idle' } : { status: 'checking' });
    run(
      async () => {
        await Promise.all(
          spacingProperties
            .filter((property) => properties.includes(property) !== previous.includes(property))
            .map((property) => setSpacing(pageTab, property, properties.includes(property))),
        );
        return properties.length === 0 ? null : findClippedText(pageTab, properties);
      },
      () => setApplied(previous),
    );
  }

  function toggle(property: SpacingProperty, on: boolean): void {
    change(
      on
        ? spacingProperties.filter((item) => item === property || current.includes(item))
        : current.filter((item) => item !== property),
    );
  }

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  const allApplied = current.length === spacingProperties.length;

  return (
    <div className="text-spacing">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <div className="text-spacing__settings">
        <fieldset className="text-spacing__group">
          <legend className="text-spacing__legend">{i18n.t('textSpacing.legend')}</legend>
          {spacingProperties.map((property) => (
            <label key={property} className="text-spacing__option">
              <input
                className="text-spacing__input"
                type="checkbox"
                checked={current.includes(property)}
                disabled={locked}
                onChange={(event) => toggle(property, event.target.checked)}
              />
              <span className="text-spacing__name">
                {i18n.t(`textSpacing.properties.${property}`)}
              </span>
            </label>
          ))}
          <button
            className="button text-spacing__all"
            type="button"
            disabled={locked}
            onClick={() => change(allApplied ? [] : [...spacingProperties])}
          >
            {i18n.t(allApplied ? 'textSpacing.removeAll' : 'textSpacing.applyAll')}
          </button>
        </fieldset>
        {error !== null && <ErrorText>{error}</ErrorText>}
      </div>
      <div className="text-spacing__results">
        <div className="text-spacing__status" role="status">
          {shown.status === 'checking' && <Loader label={i18n.t('textSpacing.checking')} />}
          {shown.status === 'ready' &&
            (shown.clipped.length === 0 ? (
              <VerdictBanner status="pass" title={i18n.t('textSpacing.pass')} />
            ) : (
              <VerdictBanner
                status="fail"
                title={i18n.t('textSpacing.fail', [String(shown.clipped.length)])}
              />
            ))}
        </div>
        {shown.status === 'idle' && (
          <EmptyState icon={Sparkles} text={i18n.t('textSpacing.idle')} />
        )}
        {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
        {clipped.length > 0 && (
          <ul className="result-list" aria-label={i18n.t('textSpacing.listLabel')}>
            {clipped.map((item) => (
              <li key={item.domIndex} className="result-list__item">
                <button
                  className={
                    item.domIndex === selected
                      ? 'text-spacing__button text-spacing__button--selected'
                      : 'text-spacing__button'
                  }
                  type="button"
                  onClick={() => select(item.domIndex)}
                >
                  <code className="text-spacing__element">{item.description}</code>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <IssueGuides guides={guidesFor(clipped.length > 0 ? ['clipped'] : [])} />
      <p className="text-spacing__footnote">{i18n.t('textSpacing.footnote')}</p>
    </div>
  );
}
