// GitHub Pages는 /essaine/cart 같은 주소를 직접 열면 404.html을 보여 줍니다.
// index.html을 404.html로 복사해 두면 어떤 주소로 들어와도 React 앱이 열리고, 라우터가 화면을 고릅니다.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
// 디자인 가이드(public/design-system.html)는 사이트 CSS 원본을 그대로 씀: 사본을 따로 두지 않으려고 빌드 때 복사
mkdirSync('dist/src/styles', { recursive: true });
for (const f of ['tokens.css', 'components.css']) copyFileSync(`src/styles/${f}`, `dist/src/styles/${f}`);
console.log('spa-fallback: dist/404.html, dist/.nojekyll, dist/src/styles (디자인 가이드 CSS)');
