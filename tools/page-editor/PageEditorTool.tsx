import { useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusText } from '@/components/StatusText';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { announcePageEffects } from '@/utils/page-effects-event';
import { usePageScan } from '@/utils/use-page-scan';
import { readEditing, startEditing, stopEditing, type EditingState } from './editing';
import './page-editor-tool.scss';

export function PageEditorTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(readEditing, []);
  const [changed, setChanged] = useState<EditingState | null>(null);
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { tabId } = scan;
  const state = changed ?? scan.data;

  function run(action: () => Promise<void>, restores: boolean): void {
    setError(null);
    setRestored(false);
    action()
      .then(() => runInTab(tabId, readEditing, []))
      .then(
        (result) => {
          setChanged(result);
          setRestored(restores);
          announcePageEffects();
        },
        (reason: unknown) => setError(i18n.t('pageEditor.error', [errorMessage(reason)])),
      );
  }

  return (
    <div className="page-editor">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <div className="switch-group">
        <Switch
          id="page-editor-on"
          label={i18n.t('pageEditor.toggle')}
          checked={state.on}
          grouped
          onChange={(on) =>
            run(
              () =>
                on ? runInTab(tabId, startEditing, []) : runInTab(tabId, stopEditing, [false]),
              false,
            )
          }
        />
        <div className="switch-group__help">
          <p className="switch-group__text">
            {i18n.t(state.on ? 'pageEditor.helpOn' : 'pageEditor.help')}
          </p>
        </div>
      </div>
      <button
        className={state.on || state.edited ? 'button' : 'button button--unavailable'}
        type="button"
        // Not disabled: the button would lose the focus once the texts are back.
        aria-disabled={!state.on && !state.edited}
        onClick={() => {
          if (state.on || state.edited) {
            run(() => runInTab(tabId, stopEditing, [true]), true);
          }
        }}
      >
        {i18n.t('pageEditor.restore')}
      </button>
      <StatusText
        status={restored ? { isError: false, message: i18n.t('pageEditor.restored') } : null}
      />
      {error !== null && <ErrorText>{error}</ErrorText>}
      <p className="page-editor__footnote">{i18n.t('pageEditor.footnote')}</p>
    </div>
  );
}
