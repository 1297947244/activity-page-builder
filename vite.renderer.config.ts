import { defineConfig, transformWithEsbuild } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [
    vue(),
    {
      // Vite 的 ES 库模式会强制保留空白(为了下游打包器友好),这里在最终 chunk 上再压一次
      name: 'minify-es-lib-chunk',
      enforce: 'post',
      async renderChunk(code, chunk) {
        const result = await transformWithEsbuild(code, chunk.fileName, {
          minify: true,
          target: 'esnext',
          format: 'esm',
          charset: 'utf8',
        })
        return { code: result.code, map: result.map }
      },
    },
  ],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'server/built-assets',
    emptyOutDir: true,
    manifest: true,
    minify: 'esbuild',
    lib: {
      entry: fileURLToPath(new URL('./src/renderer/runtime.ts', import.meta.url)),
      formats: ['es'],
    },
    rollupOptions: {
      output: {
        entryFileNames: 'runtime-[hash].js',
        chunkFileNames: 'chunk-[name]-[hash].js',
        assetFileNames: 'runtime-[hash][extname]',
        manualChunks(id) {
          // 3D 场景与 three 走动态导入独立分包,首屏不加载
          if (id.includes('/src/components/render/product3d/')) return
          if (id.includes('/node_modules/three/')) return
          if (id.includes('node_modules')) return 'vendor'
          if (id.includes('/src/components/render/')) return 'components'
          if (id.includes('/src/editor/defaults.ts')) return 'components'
        },
      },
    },
  },
})
