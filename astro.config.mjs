import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';

// 部署在用户站点：https://yeushin.github.io
export default defineConfig({
  site: 'https://yeushin.github.io',
  base: '/',
  // Vue 集成（虽然主要用原生 Three.js，但保留 Vue 能力供后续扩展）
  integrations: [vue({ appEntrypoint: '/src/pages/_app' })],
  // GitHub Pages 需要静态导出
  output: 'static',
  // 隐藏左下角 Astro 开发工具栏
  devToolbar: {
    enabled: false,
  },
  // 监听所有网卡，方便局域网 / 手机访问
  server: {
    host: true,
    port: 4321,
  },
  vite: {
    optimizeDeps: {
      include: ['three'],
    },
  },
});
