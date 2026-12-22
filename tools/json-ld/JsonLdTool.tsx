import { Braces, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { PageAddress } from '@/components/PageAddress';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusText, type Status } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { collectJsonLd } from './collect';
import { highlightJson, parseJsonLd, type JsonLdBlock } from './json-ld';
import { JsonTree } from './JsonTree';
import './json-ld-tool.scss';

const views = ['tree', 'raw'] as const;
type View = (typeof views)[number];

interface JsonLdItemProps {
  block: JsonLdBlock;
  number: string;
  onCopy: () => void;
}

function JsonLdItem({ block, number, onCopy }: JsonLdItemProps) {
  const [view, setView] = useState<View>('tree');
  const shownView = block.error === null ? view : 'raw';

  return (
    <li className="json-ld__block">
      <div className="json-ld__header">
        <h2 className="json-ld__name">{i18n.t('jsonLd.block', [number])}</h2>
        {block.error === null && (
          <fieldset className="json-ld__views">
            <legend className="visually-hidden">{i18n.t('jsonLd.view', [number])}</legend>
            {views.map((option) => (
              <label key={option} className="json-ld__view">
                <input
                  className="json-ld__view-input visually-hidden"
                  type="radio"
                  name={`json-ld-view-${number}`}
                  value={option}
                  checked={view === option}
                  onChange={() => setView(option)}
                />
                {i18n.t(`jsonLd.views.${option}`)}
              </label>
            ))}
          </fieldset>
        )}
        <button
          className="button button--small"
          type="button"
          aria-label={i18n.t('jsonLd.copyLabel', [number])}
          onClick={onCopy}
        >
          <Icon icon={Copy} small />
          {i18n.t('jsonLd.copy')}
        </button>
      </div>
      {block.error === null ? (
        block.types.length > 0 && (
          <p className="json-ld__types">
            {block.types.map((type) => (
              <span key={type} className="json-ld__type">
                {type}
              </span>
            ))}
          </p>
        )
      ) : (
        <p className="json-ld__invalid">{i18n.t('jsonLd.invalid', [block.error])}</p>
      )}
      {shownView === 'tree' ? (
        <JsonTree value={block.value} label={i18n.t('jsonLd.treeLabel', [number])} />
      ) : (
        <pre className="json-ld__preview">
          <code lang="en">
            {highlightJson(block.text).map((token, index) =>
              token.kind === 'plain' ? (
                token.text
              ) : (
                <span key={index} className={`json-ld__token json-ld__token--${token.kind}`}>
                  {token.text}
                </span>
              ),
            )}
          </code>
        </pre>
      )}
    </li>
  );
}

export function JsonLdTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectJsonLd, []);
  const [status, setStatus] = useState<Status | null>(null);
  const blocks = useMemo(
    () => (scan.status === 'ready' ? scan.data.sources.map(parseJsonLd) : []),
    [scan],
  );

  function copy(block: JsonLdBlock, number: string): void {
    navigator.clipboard.writeText(block.text).then(
      () => setStatus({ isError: false, message: i18n.t('jsonLd.copied', [number]) }),
      (error: unknown) =>
        setStatus({
          isError: true,
          message: i18n.t('jsonLd.copyError', [errorMessage(error)]),
        }),
    );
  }

  return (
    <div className="json-ld">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && (
        <>
          <div className="json-ld__summary">
            <PageAddress url={scan.data.url} />
            {blocks.length > 0 && (
              <p className="json-ld__count">{i18n.t('jsonLd.found', [String(blocks.length)])}</p>
            )}
          </div>
          {blocks.length === 0 ? (
            <EmptyState icon={Braces} text={i18n.t('jsonLd.none')} />
          ) : (
            <ol className="json-ld__blocks">
              {blocks.map((block, index) => {
                const number = String(index + 1);
                return (
                  <JsonLdItem
                    key={number}
                    block={block}
                    number={number}
                    onCopy={() => copy(block, number)}
                  />
                );
              })}
            </ol>
          )}
          <StatusText status={status} />
        </>
      )}
    </div>
  );
}
