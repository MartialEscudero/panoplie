import { useId, useRef } from 'react';
import { i18n } from '@/utils/i18n';
import { useHighlightColor } from '@/utils/use-highlight-color';
import { HighlightColorPicker } from './HighlightColorPicker';
import './highlight-color-button.scss';

// Opens the general highlight color in a dialog, so a tool can change it without leaving the screen.
export function HighlightColorButton({ row = false }: { row?: boolean }) {
  const color = useHighlightColor();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        ref={buttonRef}
        className={row ? 'highlight-color-button' : 'button'}
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <span
          className="highlight-color-button__swatch"
          style={{ backgroundColor: color ?? 'transparent' }}
          aria-hidden="true"
        />
        {i18n.t('highlight.button')}
      </button>
      <dialog
        ref={dialogRef}
        className="highlight-color-button__dialog"
        aria-labelledby={titleId}
        onClose={() => buttonRef.current?.focus()}
      >
        <div className="highlight-color-button__content">
          <h2 id={titleId} className="highlight-color-button__title">
            {i18n.t('highlight.title')}
          </h2>
          <HighlightColorPicker
            legend={i18n.t('highlight.legend')}
            note={i18n.t('highlight.general')}
          />
          <button
            className="button highlight-color-button__close"
            type="button"
            onClick={() => dialogRef.current?.close()}
          >
            {i18n.t('highlight.close')}
          </button>
        </div>
      </dialog>
    </>
  );
}
