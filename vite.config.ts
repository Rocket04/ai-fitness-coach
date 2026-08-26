import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const DEV_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self';";
const PROD_CSP = "default-src 'self'; script-src 'self' 'sha256-fIo7uGFNM+R20J5i2bog9+LOgSw4fCSR8ODMMjkVfDI='; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self';";

function cspPlugin() {
  return {
    name: 'csp',
    transformIndexHtml(html: string, ctx: any) {
      const isDev = ctx.server || process.env.NODE_ENV !== 'production';
      return html.replace('__CSP__', isDev ? DEV_CSP : PROD_CSP);
    },
  };
}

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/shared/tests/**/*.test.{ts,tsx}', 'src/data/tests/**/*.test.{ts,tsx}', 'src/tests/**/*.test.{ts,tsx}', 'src/domains/**/tests/*.test.{ts,tsx}', 'tests/integration/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/store/**/*.ts', 'src/domains/**/*.ts', 'src/config/**/*.ts'],
    },
  },
  plugins: [react({ include: /\.(jsx|tsx)$/ }), cspPlugin()],
  // Relative base so the built app works from any subpath (e.g. GitHub
  // Pages https://<user>.github.io/<repo>/) as well as from a domain root.
  base: './',
  server: {
    host: true,
    port: 3000,
    open: true,
    hmr: {
      overlay: false,
    },
  },
  build: {
    outDir: 'dist',
    // 'hidden' emits .map files for error reporting (e.g. Sentry) but
    // does NOT add sourceMappingURL comments to the JS chunks. This avoids
    // shipping 2.2 MB of .map data to end users on every cold load.
    sourcemap: 'hidden',
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react-vendor';
          if (id.includes('node_modules/dexie')) return 'dexie';
        },
      },
    },
  },
  publicDir: 'public',
  resolve: {
    alias: {
      '@': '/src',
      '@/ui': '/src/ui',
      '@/config': '/src/config',
    },
  },
});
