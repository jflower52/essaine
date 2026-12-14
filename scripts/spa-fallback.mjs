// GitHub Pages는 /essaine/cart 같은 주소를 직접 열면 404.html을 보여 줍니다.
// index.html을 404.html로 복사해 두면 어떤 주소로 들어와도 React 앱이 열리고, 라우터가 화면을 고릅니다.
import { copyFileSync, writeFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('spa-fallback: dist/404.html, dist/.nojekyll');
