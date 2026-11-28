import { defineConfig } from 'vite5';

const api = process.env.TELEMETRY_PROXY ?? 'http://127.0.0.1:3000';

const host = process.env.VITE_BIND ?? '127.0.0.1';
const local = ['**/_HISTORICO_DEMO_UNITY/**', '**/Incubación/**'];

export default defineConfig({
  base: './',
  server: {
    host,
    strictPort: true,
    cors: false,
    proxy: { '/api': api },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', ...local] },
    watch: { ignored: local },
  },
  preview: { host, cors: false, proxy: { '/api': api } },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } },
  },
});
