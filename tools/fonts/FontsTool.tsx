import { SearchX } from 'lucide-react';
import { useMemo } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import type { ToolViewProps } from '@/components/ToolScreen';
import { fileName } from '@/utils/file-name';
import { formatBytes } from '@/utils/format-units';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeFonts, type FamilySource } from './analyze';
import { collectFonts } from './collect';
import '@/components/result-list.scss';
import './fonts-tool.scss';

const sourceChips: Record<FamilySource, string> = {
  webFont: 'chip',
  notLoaded: 'chip chip--fail',
  generic: 'chip',
  local: 'chip',
};

const faceStatuses = ['loaded', 'loading', 'unloaded', 'error'] as const;
type FaceStatus = (typeof faceStatuses)[number];
const faceChips: Record<FaceStatus, string> = {
  loaded: 'chip',
  loading: 'chip chip--warn',
  unloaded: 'chip',
  error: 'chip chip--fail',
};

function faceStatus(status: string): FaceStatus {
  return faceStatuses.find((known) => known === status) ?? 'unloaded';
}

export function FontsTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectFonts, []);
  const families = useMemo(
    () => (scan.status === 'ready' ? analyzeFonts(scan.data.usages, scan.data.faces) : []),
    [scan],
  );
  const locale = i18n.t('lang');

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { faces, files } = scan.data;
  const number = new Intl.NumberFormat(locale);

  return (
    <div className="fonts">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <StatCounters
        counters={[
          {
            id: 'families',
            label: i18n.t('fonts.counters.families'),
            value: families.length,
            tone: 'neutral',
          },
          {
            id: 'faces',
            label: i18n.t('fonts.counters.faces'),
            value: faces.length,
            tone: 'neutral',
          },
          {
            id: 'files',
            label: i18n.t('fonts.counters.files'),
            value: files.length,
            tone: 'neutral',
          },
        ]}
      />
      <section className="fonts__section" aria-labelledby="fonts-used">
        <h2 id="fonts-used" className="fonts__heading">
          {i18n.t('fonts.used.title')}
        </h2>
        {families.length === 0 ? (
          <EmptyState icon={SearchX} text={i18n.t('fonts.used.none')} />
        ) : (
          <ul className="result-list">
            {families.map((family) => (
              <li key={family.stack} className="fonts__item">
                <span className="fonts__top">
                  <span className="fonts__family">{family.first}</span>
                  <span className={sourceChips[family.source]}>
                    {i18n.t(`fonts.sources.${family.source}`)}
                  </span>
                </span>
                <code className="fonts__stack">{family.stack}</code>
                <span className="fonts__details">
                  {i18n.t('fonts.used.details', [
                    number.format(family.elements),
                    family.sizes.map((size) => number.format(size)).join(', '),
                    family.weights.join(', '),
                  ])}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {faces.length > 0 && (
        <section className="fonts__section" aria-labelledby="fonts-faces">
          <h2 id="fonts-faces" className="fonts__heading">
            {i18n.t('fonts.faces.title')}
          </h2>
          <ul className="result-list">
            {faces.map((face) => (
              <li
                key={`${face.family}-${face.weight}-${face.style}-${face.status}`}
                className="fonts__item"
              >
                <span className="fonts__top">
                  <span className="fonts__family">{face.family}</span>
                  <span className={faceChips[faceStatus(face.status)]}>
                    {i18n.t(`fonts.faces.statuses.${faceStatus(face.status)}`)}
                  </span>
                </span>
                <span className="fonts__details">
                  {i18n.t('fonts.faces.details', [face.weight, face.style])}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {files.length > 0 && (
        <section className="fonts__section" aria-labelledby="fonts-files">
          <h2 id="fonts-files" className="fonts__heading">
            {i18n.t('fonts.files.title')}
          </h2>
          <ul className="result-list">
            {files.map((file) => (
              <li key={file.url} className="fonts__item fonts__item--row">
                <span className="fonts__file" title={file.url}>
                  {fileName(file.url) || file.url}
                </span>
                <span className="fonts__size">
                  {file.size > 0
                    ? formatBytes(file.size, locale)
                    : i18n.t('fonts.files.unknownSize')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="fonts__footnote">{i18n.t('fonts.footnote')}</p>
    </div>
  );
}
