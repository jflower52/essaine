import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 주소(https://jflower52.github.io/essaine/)의 하위 경로에 맞춤
export default defineConfig({
  base: '/essaine/',
  plugins: [react()],
  server: { port: 5520 },
});
