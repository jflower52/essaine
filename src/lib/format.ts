// 작은 도구: 금액 · 날짜 · 이미지 주소 · 마스킹 · 입력 형식
import type { Product } from '../data/types';

export const won = (n: number) => Math.round(n).toLocaleString('ko-KR') + '원';

/** Unsplash 사진 주소 (가로 w, 세로 h로 잘라 받기). 관리자가 올린 사진(data:)은 그대로 */
export const img = (id: string, w = 700, h?: number) =>
  id.startsWith('data:') ? id : `https://images.unsplash.com/photo-${id}?w=${w}${h ? `&h=${h}` : ''}&q=80&auto=format&fit=crop`;

/** 화면에 맞는 크기로 받기(가로 폭 목록). 기본값은 상품 상세 큰 사진: 빌드 때 만드는 미리 받기(spa-fallback)와 같은 값을 써야 두 번 받지 않음 */
export const shotSet = (id: string, widths = [600, 800, 1000]) => (id.startsWith('data:') ? undefined : widths.map(w => `${img(id, w, Math.round((w * 4) / 3))} ${w}w`).join(', '));
export const SHOT_SIZES = '(max-width: 767px) 100vw, 50vw';

export const priceOf = (p: Product) => p.sale || p.price;
export const saleRate = (p: Product) => Math.round((1 - p.sale / p.price) * 100);

const pad = (n: number) => String(n).padStart(2, '0');
/** 'YYYY-MM-DD'를 그 지역 자정으로 읽음(new Date('YYYY-MM-DD')는 UTC라 서쪽 시간대에서 하루 빠름) */
export const toDate = (d: Date | string) =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T00:00') : new Date(d);
export const ymd = (d: Date | string) => {
  const x = toDate(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
export const dot = (d: Date | string) => ymd(d).replaceAll('-', '.');
export const daysFrom = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return ymd(d);
};

/** n개월 전 자정. 그 달에 없는 날짜면 말일(12월 31일의 1개월 전은 11월 30일) */
export const monthsAgo = (n: number, now = new Date()) => {
  const y = now.getFullYear(), m = now.getMonth() - n;
  return new Date(Math.min(+new Date(y, m, now.getDate()), +new Date(y, m + 1, 0)));
};

/** 데모용 비밀번호 해시(FNV-1a). 평문 저장을 피하려는 용도일 뿐 보안 장치는 아닙니다. */
export const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (const ch of 'essaine:' + s) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
};

export const maskPhone = (p: string) => (p || '').replace(/^(\d{3})-(\d{3,4})-(\d{4})$/, '$1-****-$3');
export const maskId = (id: string) => (id.length <= 2 ? id + '***' : id.slice(0, 2) + '***');
export const maskMail = (m: string) => m.replace(/^[^@]+/, maskId);
/** 시 · 구까지만: 서울 성동구 왕십리로 → 서울 성동구 *** */
export const maskAddr = (a: string) => `${a.split(' ').slice(0, 2).join(' ')} ***`;

/** 휴대폰 번호 자동 하이픈: 01012345678 → 010-1234-5678 */
export const formatPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length < 11) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
};
/** 오늘 기준 만 14세 이상인지 (birth: 'YYYY-MM-DD') */
export const isOver14 = (birth: string) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 14);
  return birth <= ymd(d);
};
const validDate = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] && d < new Date() && +m[1] > 1900;
};
export const formatBirth = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 4), d.slice(4, 6), d.slice(6)].filter(Boolean).join('-'); };
/** 생년월일(선택) 검사: 회원가입 · 회원 정보 공통 */
export const birthError = (v: string) => (!v ? '' : !validDate(v) ? '생년월일을 YYYY-MM-DD 형식으로 입력해 주세요.' : isOver14(v) ? '' : '만 14세 이상만 가입할 수 있습니다.');
export const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

export const RE = {
  name: /^[가-힣a-zA-Z\s]{2,20}$/,
  phone: /^01[016789]-\d{3,4}-\d{4}$/,
  mail: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  zip: /^\d{5}$/,
};

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
