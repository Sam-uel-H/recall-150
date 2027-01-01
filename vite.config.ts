import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages'
  return {
    base: pages ? '/recall-150/' : '/',
    build: { outDir: pages ? 'dist-pages' : 'dist' },
    plugins: [
      react(),
      tailwindcss(),
      pages && {
        name: 'recall-pages',
        transformIndexHtml(html) {
          return html.replace('<head>', `<head>
    <meta name="description" content="Try Recall 150 with fictional practice history. Log a solve, schedule spaced reviews and track independent progress. No sign-in required." />
    <meta name="referrer" content="no-referrer" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'" />`)
            .replace('<title>Recall · NeetCode 150</title>', '<title>Recall 150 · Interactive demo</title>')
        },
      },
    ],
    server: { host: '127.0.0.1', port: 5187, strictPort: true },
  }
})
