import { ImageUp } from 'lucide-react';
import { useState } from 'react';
import { browser } from 'wxt/browser';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { MediaBadgeSwitch } from '@/components/MediaBadgeSwitch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { askBackground } from '@/utils/ask-background';
import { editImageRequest } from '@/utils/editor-messages';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { ImageDrop } from './ImageDrop';
import { readDataUrl } from './read-data-url';
import './image-editor-tool.scss';

async function openInEditor(file: File): Promise<void> {
  await askBackground(editImageRequest(file.name, await readDataUrl(file)));
}

export function ImageEditorTool({ surface }: ToolViewProps) {
  const [error, setError] = useState<string | null>(null);

  function open(file: File): void {
    setError(null);
    openInEditor(file).catch((reason: unknown) =>
      setError(i18n.t('imageEditor.drop.error', [errorMessage(reason)])),
    );
  }

  return (
    <div className="image-editor-tool">
      {surface === 'popup' ? (
        // Choosing a file closes the popup, which would lose it: the editor asks for it instead.
        <a
          className="button"
          href={browser.runtime.getURL('/editor.html')}
          target="_blank"
          rel="noreferrer"
        >
          <Icon icon={ImageUp} small />
          {i18n.t('imageEditor.drop.chooseImage')}
          <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
        </a>
      ) : (
        <ImageDrop onFile={open} onError={setError} />
      )}
      {error !== null && <ErrorText>{error}</ErrorText>}
      <MediaBadgeSwitch
        badge="edit"
        label={i18n.t('imageEditor.badge.label')}
        help={i18n.t('imageEditor.badge.help')}
      />
    </div>
  );
}
