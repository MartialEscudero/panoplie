import { ImageOff, SearchX, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { Icon } from '@/components/Icon';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { PageValue } from '@/components/PageValue';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeImages, countImages, imageStatuses, type AnalyzedImage } from './analyze';
import { guidesFor } from './guides';
import { collectImages, imageSelector } from './collect';
import { imageIssueText, imageName } from './texts';
import '@/components/result-list.scss';
import './image-alt-tool.scss';

const overlayPortName = 'panoplie-image-overlay';
const tones = { fail: 'fail', warn: 'warn', decorative: 'neutral', pass: 'pass' } as const;
const filters = ['all', 'fail', 'warn'] as const;
type Filter = (typeof filters)[number];

function Thumbnail({ image }: { image: AnalyzedImage }) {
  const [failed, setFailed] = useState(false);
  // Only images the page already loaded, so the panel never requests an address the page did not.
  return image.loaded && /^(https?|data):/.test(image.src) && !failed ? (
    <img
      className="image-alt__thumbnail"
      src={image.src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="image-alt__thumbnail image-alt__thumbnail--empty">
      <Icon icon={ImageOff} small />
    </span>
  );
}

export function ImageAltTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectImages, [imageSelector]);
  const [highlightAll, setHighlightAll] = useState(false);
  // Off by default: the panel cannot reuse the page cache, so each thumbnail is a new request.
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const images = useMemo(() => (scan.status === 'ready' ? analyzeImages(scan.data) : []), [scan]);
  const counts = useMemo(() => countImages(images), [images]);
  const boxes = useMemo(
    () =>
      images
        .filter((image) => image.rendered && (highlightAll || image.domIndex === selected))
        .map((image) => ({
          domIndex: image.domIndex,
          label: image.name || i18n.t(`imageAlt.status.${image.status}`),
          issue: image.status === 'fail' || image.status === 'warn',
          selected: image.domIndex === selected,
        })),
    [images, highlightAll, selected],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    imageSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('imageAlt.overlayError', [detail]),
  );

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  const shown = images
    .filter((image) => filter === 'all' || image.status === filter)
    .sort((a, b) => imageStatuses.indexOf(a.status) - imageStatuses.indexOf(b.status));

  return (
    <div className="image-alt">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && (
        <>
          <StatCounters
            counters={imageStatuses.map((status) => ({
              id: status,
              label: i18n.t(`imageAlt.counters.${status}`),
              value: counts[status],
              tone: tones[status],
            }))}
          />
          {images.length === 0 ? (
            <EmptyState icon={SearchX} text={i18n.t('imageAlt.none')} />
          ) : (
            <div className="image-alt__results">
              <div className="switch-group">
                <Switch
                  id="image-alt-highlight"
                  label={i18n.t('imageAlt.highlightAll')}
                  checked={highlightAll}
                  grouped
                  onChange={setHighlightAll}
                />
                <Switch
                  id="image-alt-thumbnails"
                  label={i18n.t('imageAlt.showThumbnails')}
                  checked={showThumbnails}
                  grouped
                  onChange={setShowThumbnails}
                />
              </div>
              <FilterTabs
                name="image-alt-filter"
                legend={i18n.t('imageAlt.filters.legend')}
                options={filters.map((id) => ({
                  id,
                  label: i18n.t(`imageAlt.filters.${id}`),
                }))}
                value={filter}
                onChange={setFilter}
              />
              {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
              {shown.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  tone="pass"
                  text={i18n.t(
                    filter === 'fail' ? 'imageAlt.noneFailing' : 'imageAlt.noneToReview',
                  )}
                />
              ) : (
                <ul className="result-list" aria-label={i18n.t('imageAlt.listLabel')}>
                  {shown.map((image) => (
                    <li key={image.domIndex} className="result-list__item">
                      <button
                        className={
                          image.domIndex === selected
                            ? 'image-alt__button image-alt__button--selected'
                            : 'image-alt__button'
                        }
                        type="button"
                        disabled={!image.rendered}
                        onClick={() => select(image.domIndex)}
                      >
                        <StatusIcon status={tones[image.status]} />
                        {showThumbnails && <Thumbnail image={image} />}
                        <span className="image-alt__text">
                          <PageValue
                            absent={image.name === ''}
                            selected={image.domIndex === selected}
                          >
                            {image.name || imageName(image)}
                          </PageValue>
                          <span className={`image-alt__issue image-alt__issue--${image.status}`}>
                            {imageIssueText(image.issue)}
                          </span>
                          <span className="image-alt__meta">
                            {i18n.t(`imageAlt.kinds.${image.kind}`)}
                            {!image.rendered && ` - ${i18n.t('imageAlt.notRendered')}`}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <IssueGuides guides={guidesFor(images.map((image) => image.issue))} />
          <p className="image-alt__footnote">{i18n.t('imageAlt.footnote')}</p>
        </>
      )}
    </div>
  );
}
