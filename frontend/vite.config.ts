// The product build (T1, T4 of the 2026-10-04 base requirements).
// - base from VITE_BASE or '/', never './': a relative base breaks every deep link below the root (failure class 1).
// - one React and one router in the bundle (resolve.dedupe): a second copy leaves the shell outside the router.
// - VERSION is the single source of the version: injected as __APP_VERSION__, written to dist/build.json with the
//   commit, so the deployed site says which build it is and the deploy check can compare it with the pushed SHA.
// - the shell's pre-paint script and the product name are written into index.html at build time.
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import { THEME_BOOT_SCRIPT } from '@fasl-work/caos-app-shell/keys';

const root = new URL('..', import.meta.url);
const VERSION = readFileSync(new URL('VERSION', root), 'utf8').trim();
const product = JSON.parse(readFileSync(new URL('product.json', root), 'utf8')) as { name: string; tagline: { en: string } };

function commit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}
const SHA = commit();

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  cacheDir: process.env.CAOS_VITE_CACHE_DIR || undefined,
  plugins: [
    react(),
    {
      name: 'caos-product-html',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%PRODUCT_NAME%', product.name)
          .replaceAll('%PRODUCT_TAGLINE%', product.tagline.en)
          .replace('<!--caos-boot-->', `<script>${THEME_BOOT_SCRIPT}</script>`),
    },
    {
      name: 'caos-build-json',
      apply: 'build',
      // Emit the build identity and the verified, downloadable synthetic export.
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'build.json',
          source: JSON.stringify({ version: VERSION, sha: SHA, built: new Date().toISOString() }, null, 2) + '\n' });
        const directory = new URL('data/derived/bake/', root);
        const index = JSON.parse(readFileSync(new URL('index.json', directory), 'utf8')) as { files: Record<string, string> };
        for (const [name, digest] of Object.entries(index.files)) {
          if (!/^[a-z0-9-]+\/[a-z]+\.json$/.test(name)) throw new Error(`Invalid bake path: ${name}`);
          const bytes = readFileSync(new URL(name, directory));
          if (createHash('sha256').update(bytes).digest('hex') !== digest) throw new Error(`Bake digest mismatch: ${name}`);
          this.emitFile({ type: 'asset', fileName: `data/bake/${name}`, source: bytes });
        }
        this.emitFile({ type: 'asset', fileName: 'data/bake/index.json', source: readFileSync(new URL('index.json', directory)) });
      },
    },
  ],
  define: {
    __APP_VERSION__: JSON.stringify(VERSION),
    __BUILD_ID__: JSON.stringify(SHA.slice(0, 7)),
  },
  resolve: { dedupe: ['react', 'react-dom', 'react-router'] },
  build: {
    outDir: process.env.CAOS_BUILD_DIR || 'dist',
    emptyOutDir: !process.env.CAOS_BUILD_DIR,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 20, includeDependenciesRecursively: false },
            { name: 'math-vendor', test: /node_modules[\\/]katex[\\/]/, priority: 10, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'src/**/*.test.tsx'] },
});
