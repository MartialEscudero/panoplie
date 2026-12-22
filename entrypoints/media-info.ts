import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { showMediaInfo } from '@/tools/media-info/page';

export default defineUnlistedScript(() => {
  showMediaInfo().catch((error: unknown) => console.error('Panoplie:', error));
});
