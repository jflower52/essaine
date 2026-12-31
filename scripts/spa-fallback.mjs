// GitHub Pages는 파일이 없는 주소에 404로 답해서, 링크를 공유해도 미리보기가 안 뜹니다.
// 그래서 주소마다 제목 · 설명 · 사진을 넣은 HTML을 만들어 둡니다(/products/trench → products/trench.html).
// 새로 쓴 글이나 주문처럼 미리 알 수 없는 주소는 404.html이 열고, 화면은 라우터가 고릅니다.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { JOURNAL, NOTICES, SEED_QNA } from '../src/data/board.ts';
import { PRODUCTS } from '../src/data/products.ts';
import { img, priceOf, SHOT_SIZES, shotSet, won } from '../src/lib/format.ts';

const home = readFileSync('dist/index.html', 'utf8');
const esc = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** 태그가 정확히 하나일 때만 바꿈: index.html이 바뀌어 못 찾으면 빌드를 멈춤 */
const swap = (html, re, value) => {
  if (html.match(new RegExp(re, 'g'))?.length !== 1) throw new Error(`index.html에서 ${re}를 하나만 찾지 못함`);
  return html.replace(re, (_, open, close) => open + esc(value) + close);
};
const page = (path, title, desc, photo, shot) => {
  let html = swap(home, /(<title>)[^<]*(<\/title>)/, `${title} | ESSAINE 에세인`);
  html = swap(html, /(<meta property="og:title" content=")[^"]*(")/, title);
  if (desc) for (const name of ['name="description"', 'property="og:description"']) html = swap(html, new RegExp(`(<meta ${name} content=")[^"]*(")`), desc);
  if (photo) html = swap(html, /(<meta property="og:image" content=")[^"]*(")/, photo);
  // 관리자 · 회원 · 주문 화면은 검색 결과에 나오지 않게
  if (NOINDEX.test(path)) html = html.replace('</head>', '<meta name="robots" content="noindex">\n</head>');
  // 상품 큰 사진은 스크립트를 기다리지 않고 바로 받기 시작
  if (shot) html = html.replace('</head>', () => `<link rel="preload" as="image" fetchpriority="high" imagesizes="${SHOT_SIZES}" imagesrcset="${esc(shotSet(shot))}">\n</head>`);
  mkdirSync(dirname(`dist/${path}`), { recursive: true });
  writeFileSync(`dist/${path}.html`, html);
};
const share = (id, crop = '&crop=faces') => img(id, 1200, 630) + crop;

const NOINDEX = /^(admin|cart|order|login|join|find-|mypage|search|board\/write)/;
const PAGES = {
  products: ['전체 상품', '재킷과 코트부터 니트, 셔츠, 원피스, 하의까지 ESSAINE의 모든 상품을 만나 보세요.'],
  about: ['브랜드 소개', '', share('1618244965061-1d27b208d6e8')],
  lookbook: ['2027 Spring 룩북'],
  cart: ['장바구니'],
  order: ['주문서 작성'],
  login: ['로그인'],
  join: ['회원가입'],
  'find-id': ['아이디 찾기'],
  'find-pw': ['비밀번호 찾기'],
  mypage: ['마이페이지'],
  board: ['게시판'],
  'board/write': ['글쓰기'],
  search: ['검색'],
  admin: ['관리자 화면', '주문 처리, 상품 등록과 수정, 문의 답변을 체험해 볼 수 있는 관리자 화면입니다.'],
  'admin/products': ['상품 관리 · 관리자'],
  'admin/qna': ['문의 답변 · 관리자'],
  'admin/log': ['작업 기록 · 관리자'],
};
// App.tsx에 새 주소가 생겼는데 여기에 없으면 빌드를 멈춤
for (const [, path] of readFileSync('src/App.tsx', 'utf8').matchAll(/path="([^"*]+)"/g)) {
  const fixed = path.replace(/\/:\w+\?$/, '');
  if (!fixed.includes(':') && !PAGES[fixed]) throw new Error(`App.tsx의 '${fixed}' 주소를 PAGES에 추가하세요`);
}

for (const [path, args] of Object.entries(PAGES)) page(path, ...args);
// 하의는 얼굴에 맞춰 자르면 옷이 안 보여서 가운데를 씀
for (const p of PRODUCTS) page(`products/${p.id}`, p.name, `${won(priceOf(p))} · ${p.h}`, share(p.img, p.cate === 'bottom' ? '' : undefined), p.img);
for (const n of [...NOTICES, ...JOURNAL]) page(`board/${n.id}`, n.t, n.body[0], n.img && share(n.img));
// 비밀글이 있어 문의 내용은 넣지 않음
for (const q of SEED_QNA) page(`board/${q.id}`, '상품 Q&A', '상품 · 배송 · 교환과 반품 문의 게시판입니다.');

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
// 디자인 가이드(public/design-system.html)는 사이트 CSS 원본을 그대로 씀: 사본을 따로 두지 않으려고 빌드 때 복사
mkdirSync('dist/src/styles', { recursive: true });
for (const f of ['tokens.css', 'components.css']) copyFileSync(`src/styles/${f}`, `dist/src/styles/${f}`);
console.log('spa-fallback: 주소별 HTML, dist/404.html, dist/.nojekyll, dist/src/styles (디자인 가이드 CSS)');
