// 게시판 글 목록을 한 모양으로 모으기: 예시 글 + 이 브라우저에서 쓴 글
import type { Notice, SeedQna, UserPost } from './types';
import { NOTICES, SEED_QNA } from './board';
import { SEED_REVIEWS } from './products';
import type { SeedReview } from './types';

export const BOARD_NAMES = { notice: '공지사항', qna: '상품 Q&A', review: '구매 후기' } as const;
export type BoardName = keyof typeof BOARD_NAMES;
/** 상품 Q&A 분류: 글쓰기 선택지와 목록 필터가 같이 씀 */
export const QNA_CATES = ['상품', '배송', '교환·반품', '기타'];
export const isBoard = (b: string | null): b is BoardName => !!b && b in BOARD_NAMES;

export type ReadablePost =
  | { kind: 'notice'; id: string; title: string; n: Notice }
  | { kind: 'qna'; id: string; title: string; secret: boolean; seed?: SeedQna; user?: UserPost }
  | { kind: 'review'; id: string; title: string; secret: false; user: UserPost };

/** 글 보기에서 쓰는 순서: 공지 → 문의(새 글 먼저) → 이 브라우저에서 쓴 후기 */
export const readablePosts = (userPosts: UserPost[]): ReadablePost[] => [
  ...NOTICES.map(n => ({ kind: 'notice' as const, id: n.id, title: n.t, n })),
  ...userPosts.filter(p => p.board === 'qna').map(p => ({ kind: 'qna' as const, id: p.id, title: p.title, secret: p.secret, user: p })),
  ...SEED_QNA.map(q => ({ kind: 'qna' as const, id: q.id, title: q.t, secret: q.s, seed: q })),
  ...userPosts.filter(p => p.board === 'review').map(p => ({ kind: 'review' as const, id: p.id, title: p.title, secret: false as const, user: p })),
];

export type { SeedReview };
export { NOTICES, SEED_QNA, SEED_REVIEWS };
