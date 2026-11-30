import { fileURLToPath, URL } from 'node:url';
import compiled from '@compiled/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const sharedDir = fileURLToPath(new URL('../../src/shared', import.meta.url));
const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const scrollLock = fileURLToPath(new URL('./src/app/shims/reactScrollLock.tsx', import.meta.url));

export default defineConfig({
  base: './',
  plugins: [
    // ADS packages ship Compiled CSS-in-JS; without this transform cssMap()
    // executes at runtime and throws in the browser.
    compiled({
      extract: true,
      importReact: false,
      transformerBabelPlugins: [
        ['@atlaskit/tokens/babel-plugin', { shouldUseAutoFallback: true }],
      ],
    }),
    react(),
    // Compiled emits an absolute URL for its extracted stylesheet; Forge serves
    // Custom UI assets from an app-specific path, so make it relative like the
    // rest of the Vite output.
    {
      name: 'relative-compiled-assets',
      transformIndexHtml(html: string): string {
        return html.replace(/href="\/assets\//g, 'href="./assets/');
      },
    },
  ],
  resolve: {
    // The aliased shim below must share React with the app: a second copy crashes every modal.
    dedupe: ['react', 'react-dom'],
    alias: {
      '@shared': sharedDir,
      // Used by @atlaskit/modal-dialog. The original injects a <style> element that
      // Forge's CSP blocks; ours locks the scroll through the CSSOM.
      'react-scrolllock': scrollLock,
    },
  },
  server: {
    fs: {
      allow: [repoRoot],
    },
  },
  build: {
    outDir: 'build',
    emptyOutDir: true,
  },
});
