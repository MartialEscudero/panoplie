import type { Browser } from 'wxt/browser';
import { knownTab, openEditor, readEditorInput, readEditorTile } from '@/utils/editor-images';
import type { EditorMessage } from '@/utils/editor-messages';
import { i18n, language, loadLanguage } from '@/utils/i18n';
import { imageName } from '@/utils/image-names';
import { mediaBadges } from '@/utils/media-badges';
import { overlayColors } from '@/utils/overlay-colors';
import { palette, theme } from '@/utils/preferences';
import type { EditButtonSetup } from './image-button';

// A page can only send the image it shows: its bytes, or its own address for a local file.
async function editImage(
  name: string,
  source: string,
  sender: Browser.runtime.MessageSender,
): Promise<true> {
  if (!source.startsWith('data:') && !(source.startsWith('file:') && source === sender.url)) {
    throw new Error('Panoplie only opens the image shown in this tab.');
  }
  const tab = sender.tab === undefined ? null : knownTab(sender.tab);
  await openEditor({ kind: 'image', name: imageName(name), source }, tab);
  return true;
}

async function editButtonSetup(): Promise<EditButtonSetup> {
  const [chosenTheme, chosenPalette, badges] = await Promise.all([
    theme.getValue(),
    palette.getValue(),
    mediaBadges.getValue(),
    language.getValue().then(loadLanguage),
  ]);
  return {
    label: i18n.t('imageEditor.badge.button'),
    theme: chosenTheme,
    colors: overlayColors[chosenPalette],
    aboveInfo: badges.info,
  };
}

export async function answerEditorMessage(
  message: EditorMessage,
  sender: Browser.runtime.MessageSender,
): Promise<unknown> {
  switch (message.type) {
    case 'panoplie-edit-image':
      return editImage(message.name, message.source, sender);
    case 'panoplie-edit-button-setup':
      return editButtonSetup();
    case 'panoplie-editor-input':
      return readEditorInput(message.id);
    case 'panoplie-editor-tile':
      return readEditorTile(message.id, message.index);
  }
}
