import { use, useEffect, useRef, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { SurfaceContext } from '@/utils/surface-context';
import { ClosePanelButton } from './ClosePanelButton';
import { ErrorText } from './ErrorText';
import { Logo } from './Icon';
import './page-change-dialog.scss';

interface PageChangeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PageChangeDialog({ open, onClose }: PageChangeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const surface = use(SurfaceContext);
  const [closeError, setCloseError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="page-change-dialog"
      aria-labelledby="page-change-title"
      aria-describedby="page-change-text"
      onClose={onClose}
    >
      <div className="page-change-dialog__content">
        <h2 id="page-change-title" className="page-change-dialog__title">
          {i18n.t('pageChange.title')}
        </h2>
        <div id="page-change-text" className="page-change-dialog__text">
          <p className="page-change-dialog__paragraph">{i18n.t('pageChange.outdated')}</p>
          <p className="page-change-dialog__paragraph">
            {i18n.t('pageChange.actionBefore')} <Logo inline /> {i18n.t('pageChange.actionAfter')}
          </p>
        </div>
        {closeError && <ErrorText>{closeError}</ErrorText>}
        <button
          className="button page-change-dialog__button"
          type="button"
          onClick={() => dialogRef.current?.close()}
        >
          {i18n.t('pageChange.close')}
        </button>
      </div>
      {surface === 'sidepanel' && <ClosePanelButton overDialog onError={setCloseError} />}
    </dialog>
  );
}
