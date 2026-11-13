import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Offline-only policy for the distributed file: inline code and styles, data: images,
// and no network of any kind (connect-src 'none'). Injected only in the build so the
// Vite dev server keeps working.
const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
  "img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; " +
  "base-uri 'none'; form-action 'none'";

function offlineCsp(): Plugin {
  return {
    name: 'projectgraph-offline-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

// License compliance for the single distributed file (ADR-024):
// - embeds LICENSE + THIRD_PARTY_NOTICES.md as inert text (<script type="text/plain">, never executed);
// - fails the build if any npm package present in the bundle is missing from THIRD_PARTY_NOTICES.md.
// `npm run notices` regenerates the notices (it sets PG_NOTICES_GENERATE to skip the check).
function licenseNotices(): Plugin {
  const generating = process.env.PG_NOTICES_GENERATE === '1';
  const read = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '');
  return {
    name: 'projectgraph-license-notices',
    apply: 'build',
    transformIndexHtml(html) {
      const license = read('LICENSE');
      const notices = read('THIRD_PARTY_NOTICES.md');
      if (!generating && (!license || !notices)) throw new Error('LICENSE or THIRD_PARTY_NOTICES.md missing (run "npm run notices").');
      const text = `ProjectGraph\n\n${license}\n\n${notices}`.replace(/<\/(script)/gi, '<\\/$1'); // keep the text block closed only by its own end tag
      return html.replace(
        '</body>',
        `  <!-- ProjectGraph is MIT licensed. License and third-party notices: the text block #projectgraph-licenses below. -->\n    <script type="text/plain" id="projectgraph-licenses">\n${text}\n</script>\n  </body>`,
      );
    },
    generateBundle(_, bundle) {
      if (generating) return;
      const notices = read('THIRD_PARTY_NOTICES.md');
      const missing = new Set<string>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const id of Object.keys(chunk.modules)) {
          const m = id.split(String.fromCharCode(92)).join('/').match(/node_modules\/((?:@[^/]+\/)?[^/]+)\//g);
          if (!m) continue;
          const name = m[m.length - 1].replace(/^node_modules\//, '').replace(/\/$/, '');
          const pj = JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')) as { version: string };
          if (!notices.includes(`## ${name}@${pj.version}\n`)) missing.add(`${name}@${pj.version}`);
        }
      }
      if (missing.size) this.error(`Bundled packages missing from THIRD_PARTY_NOTICES.md: ${[...missing].join(', ')}. Run "npm run notices".`);
    },
  };
}

// One self-contained HTML file: all JS and CSS inlined, no dynamic imports,
// no workers, no external fonts. scripts/verify-dist.mjs checks the result.
export default defineConfig({
  base: './',
  plugins: [react(), offlineCsp(), licenseNotices(), viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: {
      input: 'projectgraph.html',
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
