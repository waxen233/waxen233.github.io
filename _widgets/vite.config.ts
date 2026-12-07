import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 只用来把 React 组件打成单文件 IIFE，产物丢进 Hexo 的 source/widgets/
export default defineConfig({
  plugins: [react()],
  // lib 模式不会替换 process.env.NODE_ENV，必须手动定义，否则浏览器里直接 ReferenceError
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    lib: {
      entry: 'src/index.tsx',
      name: 'Widgets',
      formats: ['iife'],
      fileName: () => 'widgets.js',
    },
    emptyOutDir: true,
  },
})
