import { Braces, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { JsonCode } from '@/components/JsonCode';
import { JsonTree } from '@/components/JsonTree';
import { JsonViewSwitch, type JsonView } from '@/components/JsonViewSwitch';
import { PageAddress } from '@/components/PageAddress';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusText, type Status } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { collectJsonLd } from './collect';
import { parseJsonLd, type JsonLdBlock } from './json-ld';
import './json-ld-tool.scss';

interface JsonLdItemProps {
  block: JsonLdBlock;
  number: string;
  onCopy: () => void;
}

function JsonLdItem({ block, number, onCopy }: JsonLdItemProps) {
  const [view, setView] = useState<JsonView>('tree');
  const shownView = block.error === null ? view : 'raw';

  return (
    <li className="json-ld__block">
      <div className="json-ld__header">
        <h2 className="json-ld__name">{i18n.t('jsonLd.block', [number])}</h2>
        {block.error === null && (
          <JsonViewSwitch
            name={`json-ld-view-${number}`}
            legend={i18n.t('jsonLd.view', [number])}
            value={view}
            onChange={setView}
          />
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
        <JsonCode text={block.text} />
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
