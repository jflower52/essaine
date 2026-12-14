// 예전 HTML 사이트 주소(product-detail.html?id=jacket 등)로 들어오면 새 주소로 바꿔 줌
// 포트폴리오에 이미 적어 둔 링크가 깨지지 않게 하기 위함
const PAGES: Record<string, (q: URLSearchParams) => string> = {
  'index.html': () => '/',
  'product-list.html': q => (q.get('cate') ? `/products?cate=${q.get('cate')}` : '/products'),
  'product-detail.html': q => (q.get('id') ? `/products/${q.get('id')}` : '/products'),
  'cart.html': () => '/cart',
  'order.html': q => (q.get('done') ? `/order/${q.get('done')}` : '/order'),
  'login.html': q => `/login${q.toString() ? `?${q}` : ''}`,
  'join.html': () => '/join',
  'find-id.html': () => '/find-id',
  'find-pw.html': () => '/find-pw',
  'mypage.html': () => '/mypage',
  'board.html': q => (q.get('board') ? `/board?board=${q.get('board')}` : '/board'),
  'board-read.html': q => (q.get('id') ? `/board/${q.get('id')}` : '/board'),
  'board-write.html': q => `/board/write${q.toString() ? `?${q}` : ''}`,
  'about.html': () => '/about',
  'search.html': q => (q.get('q') ? `/search?q=${encodeURIComponent(q.get('q')!)}` : '/search'),
  'lookbook.html': () => '/lookbook',
};

/** 라우터가 뜨기 전에 한 번 호출: 예전 주소면 history를 새 주소로 바꿈 */
export function redirectLegacy(base: string) {
  const { pathname, search, hash } = window.location;
  if (!pathname.startsWith(base)) return;
  const page = pathname.slice(base.length).replace(/^\//, '');
  const to = PAGES[page];
  if (to) window.history.replaceState(null, '', base + to(new URLSearchParams(search)) + hash);
}
