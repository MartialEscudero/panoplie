import { ChevronDown, ChevronRight, Copy } from 'lucide-react';
import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { JsonCode } from '@/components/JsonCode';
import { JsonTree } from '@/components/JsonTree';
import { JsonViewSwitch, type JsonView } from '@/components/JsonViewSwitch';
import { StatusText, type Status } from '@/components/StatusText';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';

interface EntryRowProps {
  id: string;
  number: number;
  title: string;
  hint: string | null;
  value: unknown;
  note?: string;
  format: JsonView;
  onFormat: (format: JsonView) => void;
}

export function EntryRow({
  id,
  number,
  title,
  hint,
  value,
  note,
  format,
  onFormat,
}: EntryRowProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  const text = open ? JSON.stringify(value, null, 2) : '';

  function copy(): void {
    navigator.clipboard.writeText(text).then(
      () => setStatus({ isError: false, message: i18n.t('dataLayer.copied') }),
      (error: unknown) =>
        setStatus({
          isError: true,
          message: i18n.t('dataLayer.copyError', [errorMessage(error)]),
        }),
    );
  }

  return (
    <li className="result-list__item data-layer__item">
      <button
        className="data-layer__toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon icon={open ? ChevronDown : ChevronRight} small />
        <span className="data-layer__text">
          <span className="data-layer__name">{title}</span>
          {hint !== null && <span className="data-layer__hint">{hint}</span>}
        </span>
        <span className="data-layer__number">{number}</span>
      </button>
      {open && (
        <div className="data-layer__content">
          {note !== undefined && <p className="data-layer__note">{note}</p>}
          <div className="data-layer__actions">
            <JsonViewSwitch
              name={`data-layer-format-${id}`}
              legend={i18n.t('dataLayer.format', [title])}
              value={format}
              onChange={onFormat}
            />
            <button className="button button--small" type="button" onClick={copy}>
              <Icon icon={Copy} small />
              {i18n.t('dataLayer.copy')}
              <span className="visually-hidden">{title}</span>
            </button>
            <StatusText status={status} />
          </div>
          {format === 'tree' ? <JsonTree value={value} label={title} /> : <JsonCode text={text} />}
        </div>
      )}
    </li>
  );
}
