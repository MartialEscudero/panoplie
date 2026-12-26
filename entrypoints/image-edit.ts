import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { showEditButton } from 'shotbrush-core/editor/image-button';

export default defineUnlistedScript(() => {
  showEditButton().catch((error: unknown) => console.error('Panoplie:', error));
});
