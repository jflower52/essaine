// 상품 검색: 띄어쓰기 · 대소문자를 무시하고, 흔히 쓰는 다른 말로도 찾음
import type { Product } from '../data/types';

/** 사이트에 적힌 말 → 함께 찾아 줄 말 */
const ALIASES: [string, string][] = [
  ['재킷', '자켓 jacket'], ['코트', 'coat'], ['카디건', '가디건 cardigan'], ['니트', '스웨터 knit'],
  ['셔츠', 'shirt'], ['원피스', '드레스 dress'], ['하의', '바지 팬츠 pants'],
  ['코튼', '면 cotton'], ['린넨', 'linen'], ['울', 'wool'],
  ['차콜', '블랙 검정 검은색 black'], ['아이보리', '화이트 흰색 하얀색 크림 white'], ['그레이', '회색 gray'], ['모카', '브라운 갈색 brown'],
];
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const keysOf = (p: Product) => {
  const text = [p.name, p.cateKo, p.mat, ...p.colors.map(c => c[1]), p.newIn ? '신상품 NEW' : '', p.sale ? '세일 할인 SALE' : ''].join(' ');
  return norm([text, ...ALIASES.filter(([k]) => text.includes(k)).map(a => a[1])].join(' '));
};

/** 띄어 쓴 단어가 모두 들어 있는 상품 */
export const searchProducts = (products: Product[], term: string) => {
  const words = term.split(/\s+/).filter(Boolean).map(norm);
  return words.length ? products.filter(p => { const keys = keysOf(p); return words.every(w => keys.includes(w)); }) : [];
};
