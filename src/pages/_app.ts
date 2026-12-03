// Astro + Vue 集成入口
// 让 Vue 组件在全站可用（比如响应式状态、全局配置等）
import { createApp } from 'vue';

export default createApp({
  // 可以在这里挂全局插件
  // 例如 Pinia: app.use(createPinia())
  // 例如 Router: app.use(createRouter())
});
