import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { showEditButton } from '@/tools/image-editor/image-button';

export default defineUnlistedScript(() => {
  showEditButton().catch((error: unknown) => console.error('Panoplie:', error));
});
