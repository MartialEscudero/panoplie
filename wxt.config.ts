import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react', '@wxt-dev/i18n/module'],
  imports: false,
  zip: {
    // Mozilla rebuilds the extension from this archive: it needs the Node version, not the personal files.
    includeSources: ['**/*', '.nvmrc'],
    excludeSources: ['CLAUDE.md', 'scripts/store-screenshots/**', 'store/**', 'website/**'],
  },
  manifest: ({ browser, manifestVersion }) => ({
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    permissions: [
      'storage',
      'activeTab',
      'scripting',
      'declarativeNetRequestWithHostAccess',
      // HTTP headers follows each redirect, only on the sites the user grants for the test.
      'webRequest',
      // Chrome reads the local files opened by the user in an offscreen document.
      ...(browser === 'chrome' || browser === 'edge' ? ['offscreen'] : []),
    ],
    // Media info and the edit button run on their own in media tabs, only once the user grants this access.
    ...(manifestVersion === 2
      ? { optional_permissions: ['<all_urls>'] }
      : { optional_host_permissions: ['<all_urls>'] }),
    // The paste button of the image editor asks for it on its first use.
    ...((browser === 'chrome' || browser === 'edge') && {
      optional_permissions: ['clipboardRead'],
    }),
    action: {
      default_title: '__MSG_extName__',
    },
    commands: {
      [manifestVersion === 2 ? '_execute_browser_action' : '_execute_action']: {
        suggested_key: { default: 'Alt+Shift+P' },
      },
      // No suggested keys: the user picks them, so that they never clash with a site or a program.
      'capture-visible': { description: '__MSG_capture_commands_visible__' },
      'capture-zone': { description: '__MSG_capture_commands_zone__' },
      'capture-page': { description: '__MSG_capture_commands_page__' },
    },
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          // Firefox refuses the storage API to an add-on without a fixed ID, even a temporary one.
          id: 'panoplie@panoplie.app',
          strict_min_version: '128.0',
          data_collection_permissions: {
            required: ['none'],
          },
        },
      },
    }),
  }),
});
