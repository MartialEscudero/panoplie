import { ExternalLink, ImageUp } from 'lucide-react';
import { useState } from 'react';
import { browser } from 'wxt/browser';
import shotbrushLogo from '@/assets/shotbrush.svg';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { MediaBadgeSwitch } from '@/components/MediaBadgeSwitch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { askBackground } from 'shotbrush-core/utils/ask-background';
import { editImageRequest } from 'shotbrush-core/utils/editor-messages';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { shotbrushFromEditorUrl } from '@/utils/support-links';
import { ImageDrop } from 'shotbrush-core/editor/ImageDrop';
import { readDataUrl } from 'shotbrush-core/editor/read-data-url';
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
      <a
        className="image-editor-tool__shotbrush"
        href={shotbrushFromEditorUrl}
        target="_blank"
        rel="noreferrer"
      >
        <img className="image-editor-tool__logo" src={shotbrushLogo} alt="" />
        <span className="image-editor-tool__text">
          <span className="image-editor-tool__label">{i18n.t('support.shotbrush')}</span>
          <span className="image-editor-tool__hint">{i18n.t('support.shotbrushHint')}</span>
        </span>
        <Icon icon={ExternalLink} small />
        <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
      </a>
    </div>
  );
}
