import { Fragment, useMemo, useState } from 'react';
import { Loader } from '@/components/Loader';
import { PageAddress } from '@/components/PageAddress';
import { PageScanStatus } from '@/components/PageScanStatus';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { StatusText, type Status } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { collectShare } from './collect';
import { formats, type Format } from './formats';
import { buildPreview, checkTags, imageFindings } from './share';
import { ShareCards } from './ShareCards';
import { findingText, imageDetailRows } from './texts';
import { useImageInfo, type ImageState } from './use-image-info';
import '@/components/result-list.scss';
import './share-preview-tool.scss';

function ImageDetails({ image }: { image: ImageState }) {
  return imageDetailRows(image, document.documentElement.lang).map(([term, detail]) => (
    <Fragment key={term}>
      <dt className="share-preview__term">{term}</dt>
      <dd className="share-preview__detail">{detail}</dd>
    </Fragment>
  ));
}

export function SharePreviewTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectShare, []);
  const [format, setFormat] = useState<Format | 'auto'>('auto');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [copyStatus, setCopyStatus] = useState<Status | null>(null);
  const analysis = useMemo(
    () =>
      scan.status === 'ready'
        ? { preview: buildPreview(scan.data), findings: checkTags(scan.data) }
        : null,
    [scan],
  );
  const image = useImageInfo(analysis?.preview.image ?? null);

  if (scan.status !== 'ready' || analysis === null) {
    return (
      <div className="share-preview">
        <PageScanStatus scan={scan} onRescan={onRescan} />
      </div>
    );
  }

  const { preview } = analysis;
  const findings = [...analysis.findings, ...imageFindings(image, document.documentElement.lang)];
  const tags = scan.data.tags;

  function copyTags(): void {
    navigator.clipboard.writeText(tags.map((tag) => `${tag.key} : ${tag.value}`).join('\n')).then(
      () => setCopyStatus({ isError: false, message: i18n.t('sharePreview.tags.copied') }),
      (error: unknown) =>
        setCopyStatus({
          isError: true,
          message: i18n.t('sharePreview.tags.copyError', [errorMessage(error)]),
        }),
    );
  }

  return (
    <div className="share-preview">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <div className="share-preview__summary">
        <PageAddress url={scan.data.url} />
        <StatCounters
          counters={(['fail', 'warn', 'pass'] as const).map((status) => ({
            id: status,
            label: i18n.t(`sharePreview.counters.${status}`),
            value: findings.filter((item) => item.status === status).length,
            tone: status,
          }))}
        />
      </div>

      <section className="share-preview__section" aria-labelledby="share-preview-cards">
        <h2 id="share-preview-cards" className="share-preview__title">
          {i18n.t('sharePreview.cards.title')}
        </h2>
        <SegmentedControl
          card
          columns={2}
          name="share-preview-format"
          legend={i18n.t('sharePreview.cards.format.legend')}
          options={(['auto', ...formats] as const).map((value) => ({
            value,
            label: i18n.t(`sharePreview.cards.format.${value}`),
          }))}
          value={format}
          onChange={setFormat}
        />
        <SegmentedControl
          card
          columns={2}
          name="share-preview-theme"
          legend={i18n.t('sharePreview.cards.theme.legend')}
          options={(['light', 'dark'] as const).map((value) => ({
            value,
            label: i18n.t(`sharePreview.cards.theme.${value}`),
          }))}
          value={theme}
          onChange={setTheme}
        />
        <ShareCards
          preview={preview}
          image={image}
          lang={scan.data.lang}
          themeColor={scan.data.themeColor}
          format={format}
          dark={theme === 'dark'}
        />
      </section>

      <section className="share-preview__section" aria-labelledby="share-preview-checks">
        <h2 id="share-preview-checks" className="share-preview__title">
          {i18n.t('sharePreview.checks')}
        </h2>
        <ul className="result-list">
          {findings.map((item) => (
            <li
              key={`${item.code}-${item.values.join('-')}`}
              className="result-list__item share-preview__finding"
            >
              <StatusIcon status={item.status} />
              <span>
                <span className="visually-hidden">
                  {i18n.t(`sharePreview.status.${item.status}`)}{' '}
                </span>
                {findingText(item)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="share-preview__section" aria-labelledby="share-preview-image">
        <h2 id="share-preview-image" className="share-preview__title">
          {i18n.t('sharePreview.image.title')}
        </h2>
        <div className="share-preview__card">
          {preview.image === null ? (
            <p className="share-preview__note">{i18n.t('sharePreview.image.none')}</p>
          ) : (
            <dl className="share-preview__details">
              <dt className="share-preview__term">{i18n.t('sharePreview.image.address')}</dt>
              <dd className="share-preview__detail">{preview.image}</dd>
              <dt className="share-preview__term">{i18n.t('sharePreview.image.alt')}</dt>
              <dd className="share-preview__detail" lang={scan.data.lang || undefined}>
                {preview.imageAlt || i18n.t('sharePreview.image.noAlt')}
              </dd>
              <ImageDetails image={image} />
            </dl>
          )}
          {image.status === 'loading' && (
            <p className="share-preview__note" role="status">
              <Loader label={i18n.t('sharePreview.image.loading')} />
            </p>
          )}
          {image.status === 'error' && (
            <p className="share-preview__note share-preview__note--error">
              {i18n.t('sharePreview.image.loadError', [image.error])}
            </p>
          )}
        </div>
      </section>

      <section className="share-preview__section" aria-labelledby="share-preview-tags">
        <div className="share-preview__heading">
          <h2 id="share-preview-tags" className="share-preview__title">
            {i18n.t('sharePreview.tags.title')}
          </h2>
          {tags.length > 0 && (
            <button className="button button--small" type="button" onClick={copyTags}>
              {i18n.t('sharePreview.tags.copy')}
            </button>
          )}
        </div>
        <StatusText status={copyStatus} />
        {tags.length === 0 ? (
          <p className="share-preview__note">{i18n.t('sharePreview.tags.none')}</p>
        ) : (
          <div className="share-preview__card">
            <table className="share-preview__table">
              <caption className="visually-hidden">{i18n.t('sharePreview.tags.caption')}</caption>
              <thead>
                <tr>
                  <th scope="col" className="share-preview__cell share-preview__cell--head">
                    {i18n.t('sharePreview.tags.key')}
                  </th>
                  <th scope="col" className="share-preview__cell share-preview__cell--head">
                    {i18n.t('sharePreview.tags.value')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {tags.map((tag, index) => (
                  <tr key={`${tag.key}-${index}`}>
                    <th scope="row" className="share-preview__cell share-preview__cell--key">
                      {tag.key}
                    </th>
                    <td className="share-preview__cell" lang={scan.data.lang || undefined}>
                      {tag.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
