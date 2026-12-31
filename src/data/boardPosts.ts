// 게시판 글 목록을 한 모양으로 모으기: 예시 글 + 이 브라우저에서 쓴 글
import type { Notice, SeedQna, SeedReview, UserPost } from './types';
import { JOURNAL, NOTICES, SEED_QNA } from './board';
import { SEED_REVIEWS } from './products';

export const BOARD_NAMES = { notice: '공지사항', journal: '저널', qna: '상품 Q&A', review: '구매 후기' } as const;
export type BoardName = keyof typeof BOARD_NAMES;
/** 상품 Q&A 분류: 글쓰기 선택지와 목록 필터가 같이 씀 */
export const QNA_CATES = ['상품', '배송', '교환·반품', '기타'];
export const isBoard = (b: string | null): b is BoardName => !!b && Object.hasOwn(BOARD_NAMES, b);

/** 목록용 후기: 이 브라우저에서 쓴 후기 + 예시 후기를 같은 모양으로 (게시판 · 상품 상세 공통) */
export const reviewRows = (user: UserPost[], seed: SeedReview[]) => [
  ...user.map(r => ({ key: r.id, p: r.pid, st: r.rating, w: r.w, d: r.d, o: r.opt, b: '', title: r.title, t: r.body, img: '', photos: r.photos })),
  ...seed.map((r, i) => ({ key: `s${i}`, ...r, title: '', photos: [] as string[] })),
];

/** 목록용 문의: 이 브라우저에서 쓴 문의 + 예시 문의 (게시판 · 상품 상세 공통) */
export const qnaRows = (user: UserPost[], seed: SeedQna[], answers: Record<string, string>) => [
  ...user.map(q => ({ id: q.id, c: q.cate, p: q.pid, t: q.title, w: q.w, d: q.d, s: q.secret, done: false })),
  ...seed,
].map(q => ({ ...q, done: q.done || !!answers[q.id] }));

export type ReadablePost =
  | { kind: 'notice' | 'journal'; id: string; title: string; n: Notice }
  | { kind: 'qna'; id: string; title: string; secret: boolean; seed?: SeedQna; user?: UserPost }
  | { kind: 'review'; id: string; title: string; secret: false; user: UserPost };

/** 글 보기에서 쓰는 순서: 공지 → 저널 → 문의(새 글 먼저) → 이 브라우저에서 쓴 후기 */
export const readablePosts = (userPosts: UserPost[]): ReadablePost[] => [
  ...NOTICES.map(n => ({ kind: 'notice' as const, id: n.id, title: n.t, n })),
  ...JOURNAL.map(n => ({ kind: 'journal' as const, id: n.id, title: n.t, n })),
  ...userPosts.filter(p => p.board === 'qna').map(p => ({ kind: 'qna' as const, id: p.id, title: p.title, secret: p.secret, user: p })),
  ...SEED_QNA.map(q => ({ kind: 'qna' as const, id: q.id, title: q.t, secret: q.s, seed: q })),
  ...userPosts.filter(p => p.board === 'review').map(p => ({ kind: 'review' as const, id: p.id, title: p.title, secret: false as const, user: p })),
];

export { JOURNAL, NOTICES, SEED_QNA, SEED_REVIEWS };
