import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es', 'cjs'],
      fileName: (format) => `grid-react.${format === 'es' ? 'js' : 'cjs'}`,
      cssFileName: 'style',
    },
    sourcemap: true,
    rollupOptions: { external: (id) => /^(react(?:-dom)?(?:\/|$)|@daracl\/grid$)/.test(id) },
  },
  test: { environment: 'jsdom', setupFiles: ['./test/setup.ts'] },
});
