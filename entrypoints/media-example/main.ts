import { showMediaInfo } from '@/tools/media-info/page';
import { i18n, language, loadLanguage } from '@/utils/i18n';
import './media-example.scss';

const image = document.querySelector('img');
if (image === null) {
  throw new Error('Panoplie: the sample image is missing.');
}
const sample = image;

// Browsers never run an extension's scripts in its own files opened alone: this page shows the sample the same way.
language
  .getValue()
  .then(loadLanguage)
  .then(() => {
    document.documentElement.lang = i18n.t('lang');
    sample.alt = i18n.t('mediaInfo.exampleAlt');
    return showMediaInfo({ url: sample.src, contentType: 'image/jpeg' });
  })
  .catch((error: unknown) => console.error('Panoplie: the sample could not be shown.', error));
