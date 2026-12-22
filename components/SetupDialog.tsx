import { use, useEffect, useRef, useState } from 'react';
import { i18n } from '@/utils/i18n';
import type { MediaBadge } from '@/utils/media-badges';
import { SurfaceContext } from '@/utils/surface-context';
import type { ToolId } from '@/utils/tools';
import { useMediaBadges } from '@/utils/use-media-badges';
import { ClosePanelButton } from './ClosePanelButton';
import { ErrorText } from './ErrorText';
import { HighlightColorPicker } from './HighlightColorPicker';
import { Logo } from './Icon';
import { LanguageSetting } from './LanguageSetting';
import { MediaFilesHelp } from './MediaFilesHelp';
import { PaletteSetting } from './PaletteSetting';
import { Switch } from './Switch';
import { ThemeSetting } from './ThemeSetting';
import { ToolTile } from './ToolTile';
import './setup-dialog.scss';

const features: { badge: MediaBadge; toolId: ToolId }[] = [
  { badge: 'edit', toolId: 'imageEditor' },
  { badge: 'info', toolId: 'mediaInfo' },
];

interface SetupDialogProps {
  languageChanged: boolean;
  onDone: () => void;
}

// Between the choice of a profile and the guided tour. Each choice is saved at once.
export function SetupDialog({ languageChanged, onDone }: SetupDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const surface = use(SurfaceContext);
  const { states, filesAllowed, error, change, openExtensionPage } = useMediaBadges();
  const [closeError, setCloseError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    }
  }, []);

  // The button goes away once all is on: the focus moves to the first switch before that.
  function enableAll(): void {
    document.getElementById(`setup-${features[0]?.badge}`)?.focus();
    change({ edit: true, info: true });
  }

  return (
    <dialog
      ref={dialogRef}
      className="setup-dialog"
      aria-labelledby="setup-title"
      aria-describedby="setup-intro"
      onClose={onDone}
    >
      <div className="setup-dialog__body">
        <div className="setup-dialog__content">
          <header className="setup-dialog__hero">
            <Logo large />
            <h2 ref={titleRef} id="setup-title" className="setup-dialog__title" tabIndex={-1}>
              {i18n.t('setup.title')}
            </h2>
            <p id="setup-intro" className="setup-dialog__intro">
              {i18n.t('setup.intro')}
            </p>
          </header>

          <section className="setup-dialog__section" aria-labelledby="setup-features">
            <div className="setup-dialog__heading-row">
              <h3 id="setup-features" className="setup-dialog__heading">
                {i18n.t('setup.features')}
              </h3>
              {states !== null && !(states.edit && states.info) && (
                <button className="button button--small" type="button" onClick={enableAll}>
                  {i18n.t('setup.enableAll')}
                </button>
              )}
            </div>
            {states !== null && (
              <ul className="setup-dialog__card">
                {features.map(({ badge, toolId }) => (
                  <li key={badge} className="setup-dialog__feature">
                    <span className="setup-dialog__feature-icon">
                      <ToolTile toolId={toolId} />
                    </span>
                    <div className="setup-dialog__feature-text">
                      <Switch
                        id={`setup-${badge}`}
                        label={i18n.t(`setup.${badge}.label`)}
                        checked={states[badge]}
                        grouped
                        onChange={(enabled) => change({ [badge]: enabled })}
                      />
                      <p className="setup-dialog__feature-help">{i18n.t(`setup.${badge}.help`)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {error !== null && <ErrorText>{error}</ErrorText>}
            {states !== null && (states.edit || states.info) && !filesAllowed && (
              <MediaFilesHelp onOpen={openExtensionPage} />
            )}
            <p className="setup-dialog__note">{i18n.t('mediaBadge.permission')}</p>
          </section>

          <section className="setup-dialog__section" aria-labelledby="setup-display">
            <h3 id="setup-display" className="setup-dialog__heading">
              {i18n.t('settings.sections.display')}
            </h3>
            <div className="setup-dialog__card">
              <div className="setup-dialog__row">
                <PaletteSetting />
              </div>
              <div className="setup-dialog__row">
                <ThemeSetting />
              </div>
              <div className="setup-dialog__row">
                <HighlightColorPicker
                  legend={i18n.t('highlight.title')}
                  note={i18n.t('highlight.general')}
                />
              </div>
              <div className="setup-dialog__row">
                <LanguageSetting focusOnMount={languageChanged} />
              </div>
            </div>
          </section>
        </div>
        <footer className="setup-dialog__footer">
          {closeError && <ErrorText>{closeError}</ErrorText>}
          <button
            className="button button--primary"
            type="button"
            onClick={() => dialogRef.current?.close()}
          >
            {i18n.t('setup.done')}
          </button>
        </footer>
      </div>
      {surface === 'sidepanel' && <ClosePanelButton overDialog onError={setCloseError} />}
    </dialog>
  );
}
