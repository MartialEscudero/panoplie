import { browser } from 'wxt/browser';
import { i18n } from '@/utils/i18n';

const clipboardAccess = { permissions: ['clipboardRead' as const] };

// Chrome cannot ask for the clipboard from its side panel, only for a permission. Firefox shows its own button.
const needsPermission = browser.runtime
  .getManifest()
  .optional_permissions?.includes('clipboardRead');

// Called during a click, before any await: the browser only asks for a permission then.
export async function readPastedImage(): Promise<File> {
  if (needsPermission && !(await browser.permissions.request(clipboardAccess))) {
    throw new Error(i18n.t('imageEditor.drop.clipboardRefused'));
  }
  let items: ClipboardItem[];
  try {
    items = await navigator.clipboard.read();
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      throw new Error(i18n.t('imageEditor.drop.clipboardRefused'), { cause: error });
    }
    throw error;
  }
  for (const item of items) {
    const type = item.types.find((name) => name.startsWith('image/'));
    if (type !== undefined) {
      return new File([await item.getType(type)], 'image', { type });
    }
  }
  throw new Error(i18n.t('imageEditor.drop.noImage'));
}
