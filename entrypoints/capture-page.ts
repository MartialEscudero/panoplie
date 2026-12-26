import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { capturePage } from 'shotbrush-core/capture/page';
import { loaderLogo } from '@/utils/loader-logo';
import { removeRuler } from '@/utils/page-picker';

export default defineUnlistedScript(() => {
  capturePage({
    logo: loaderLogo,
    // The column grid covers each screen the same way.
    everywhere: '[data-panoplie-grid]',
    clearPage: removeRuler,
  }).catch((error: unknown) => console.error('Panoplie:', error));
});
