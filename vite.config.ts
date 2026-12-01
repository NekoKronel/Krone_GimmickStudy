import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base: './' にしておくと dist をどこに置いても（GitHub Pages のサブパスでも）動く
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: false },
  // 技術データ(JSON)を本体に同梱しているため、メインチャンクはやや大きめ（gzip 約170KB）
  build: { chunkSizeWarningLimit: 900 },
});
