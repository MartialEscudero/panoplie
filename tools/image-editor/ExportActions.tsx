import { ChevronDown, Copy, Download } from 'lucide-react';
import { useRef } from 'react';
import { FilterTabs } from '@/components/FilterTabs';
import { Icon } from '@/components/Icon';
import { Tooltip } from '@/components/Tooltip';
import { i18n } from '@/utils/i18n';
import {
  exportScales,
  findFormat,
  imageFormats,
  type ExportChoice,
  type ExportScale,
} from './formats';
import './export-actions.scss';

interface ExportActionsProps {
  choice: ExportChoice;
  exportScale: ExportScale;
  size: { width: number; height: number };
  busy: boolean;
  onChoice: (choice: ExportChoice) => void;
  onExportScale: (scale: ExportScale) => void;
  onCopy: () => void;
  onDownload: () => void;
}

export function ExportActions({
  choice,
  exportScale,
  size,
  busy,
  onChoice,
  onExportScale,
  onCopy,
  onDownload,
}: ExportActionsProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const { label } = findFormat(choice.format);
  const unavailable = busy ? ' button--unavailable' : '';

  return (
    <div className="export-actions">
      {/* Not disabled during the work: the button would lose the focus. */}
      <button
        className={`button${unavailable}`}
        type="button"
        aria-disabled={busy}
        onClick={busy ? undefined : onCopy}
      >
        <Icon icon={Copy} small />
        {i18n.t('imageEditor.copy')}
      </button>
      <div className="export-actions__split">
        <button
          className={`button button--primary export-actions__download${unavailable}`}
          type="button"
          aria-disabled={busy}
          aria-label={i18n.t('imageEditor.download', [label])}
          onClick={busy ? undefined : onDownload}
        >
          <Icon icon={Download} small />
          <span className="export-actions__long">{i18n.t('imageEditor.download', [label])}</span>
          <span className="export-actions__short">{label}</span>
        </button>
        <Tooltip label={i18n.t('imageEditor.chooseFormat')}>
          <button
            className="button button--primary export-actions__toggle"
            type="button"
            aria-label={i18n.t('imageEditor.chooseFormat')}
            popoverTarget="export-menu"
          >
            <Icon icon={ChevronDown} small />
          </button>
        </Tooltip>
      </div>
      {/* A native popover closes with Escape or a click outside, and gives the focus back. */}
      <div ref={menuRef} id="export-menu" className="export-menu" popover="auto">
        <fieldset className="export-menu__formats">
          <legend className="visually-hidden">{i18n.t('imageEditor.format')}</legend>
          {imageFormats.map((format) => (
            <label
              key={format.id}
              htmlFor={`export-${format.id}`}
              className={
                format.id === choice.format
                  ? 'export-menu__format export-menu__format--active'
                  : 'export-menu__format'
              }
            >
              <input
                id={`export-${format.id}`}
                className="export-menu__radio"
                type="radio"
                name="export-format"
                checked={format.id === choice.format}
                onChange={() => onChoice({ ...choice, format: format.id })}
              />
              <span className="export-menu__name">{format.label}</span>
              <span className="export-menu__help">
                {i18n.t(`imageEditor.formats.${format.id}`)}
              </span>
            </label>
          ))}
        </fieldset>
        {choice.format !== 'png' && (
          <label className="export-menu__quality">
            {i18n.t('imageEditor.quality')}
            <input
              className="export-menu__range"
              type="range"
              min={30}
              max={100}
              step={5}
              value={choice.quality}
              onChange={(event) => onChoice({ ...choice, quality: event.target.valueAsNumber })}
            />
            <output className="export-menu__value">{choice.quality} %</output>
          </label>
        )}
        <div className="export-menu__size">
          <p className="export-menu__size-title">
            {i18n.t('imageEditor.exportSize')}
            <span className="export-menu__help" aria-live="polite">
              {size.width} × {size.height} px
            </span>
          </p>
          <FilterTabs
            name="export-scale"
            legend={i18n.t('imageEditor.exportSize')}
            options={exportScales.map((id) => ({ id, label: `${id} %` }))}
            value={exportScale}
            onChange={onExportScale}
          />
        </div>
        <button
          className="button button--primary"
          type="button"
          disabled={busy}
          onClick={() => {
            menuRef.current?.hidePopover();
            onDownload();
          }}
        >
          {i18n.t('imageEditor.download', [label])}
        </button>
      </div>
    </div>
  );
}
