// 페이지 주소 모음: 링크를 한 곳에서 관리
export const to = {
  home: '/',
  list: (cate?: string) => (cate && cate !== 'all' ? `/products?cate=${cate}` : '/products'),
  product: (id: string) => `/products/${id}`,
  cart: '/cart',
  order: '/order',
  orderDone: (no: string) => `/order/${no}`,
  login: (opt: { next?: string; tab?: 'guest' } = {}) => {
    const q = new URLSearchParams();
    if (opt.next) q.set('next', opt.next);
    if (opt.tab) q.set('tab', opt.tab);
    return `/login${q.size ? `?${q}` : ''}`;
  },
  join: '/join',
  findId: '/find-id',
  findPw: '/find-pw',
  mypage: (hash = '') => `/mypage${hash}`,
  board: (board?: string) => (board ? `/board?board=${board}` : '/board'),
  post: (id: string) => `/board/${id}`,
  write: (board: 'qna' | 'review', opt: { pid?: string; order?: string } = {}) => {
    const q = new URLSearchParams({ board });
    if (opt.pid) q.set('pid', opt.pid);
    if (opt.order) q.set('order', opt.order);
    return `/board/write?${q}`;
  },
  about: '/about',
  search: (q?: string) => (q ? `/search?q=${encodeURIComponent(q)}` : '/search'),
  lookbook: '/lookbook',
  admin: (tab?: 'products' | 'qna' | 'log') => (tab ? `/admin/${tab}` : '/admin'),
};

/** 로그인 뒤 돌아갈 주소로 써도 되는 값인지 (같은 사이트 안의 경로와 #구역만) */
export const safeNext = (next: string | null) => (next && /^\/[a-z0-9/-]*(#[a-z]+)?$/.test(next) && !next.startsWith('//') ? next : null);
