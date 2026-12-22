import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://panoplie.app',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self'",
        "font-src 'self'",
        'connect-src https://stats.lab.martialescudero.com',
        "base-uri 'none'",
        "form-action 'none'",
      ],
      scriptDirective: { resources: ["'self'", 'https://stats.lab.martialescudero.com'] },
    },
  },
});
