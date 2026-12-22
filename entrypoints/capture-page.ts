import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { capturePage } from '@/tools/capture/page';

export default defineUnlistedScript(() => {
  capturePage().catch((error: unknown) => console.error('Panoplie:', error));
});
