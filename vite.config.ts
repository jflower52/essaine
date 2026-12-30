import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 보안 정책(CSP): 허용한 곳의 스크립트 · 스타일 · 사진만 불러옴. 새 외부 주소를 쓰면 여기에 추가
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net",
  "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https://images.unsplash.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

// GitHub Pages 주소(https://jflower52.github.io/essaine/)의 하위 경로에 맞춤
export default defineConfig({
  base: '/essaine/',
  plugins: [
    react(),
    {
      name: 'csp',
      apply: 'build', // 개발 서버는 인라인 스크립트를 써서 제외
      transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' as const }],
    },
  ],
  server: { port: 5520 },
});
