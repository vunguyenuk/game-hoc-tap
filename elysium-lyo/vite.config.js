import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'elysium-original-module',
    transformIndexHtml: {
      order: 'post',
      // Module game phải được trình duyệt defer trước DOMContentLoaded như HTML gốc.
      // Chỉ dynamic import sau sự kiện này sẽ bỏ lỡ binding N/đóng/kéo Nature Manager.
      handler: () => [{ tag: 'script', attrs: { type: 'module', src: '/assets/2bfa3222.js' }, injectTo: 'head' }],
    },
  }],
  build: { chunkSizeWarningLimit: 1200 },
  server: { host: true },
});
