// ESSAINE 데이터 타입: 상품 · 장바구니 · 회원 · 주문 · 게시글

export type CateSlug = 'outer' | 'knit' | 'top' | 'dress' | 'bottom';
export type Color = readonly [hex: string, name: string];

export interface Category { slug: CateSlug; ko: string; en: string }

export interface Product {
  id: string;
  cate: CateSlug;
  cateKo: string;
  name: string;
  img: string;
  hover: string;
  alt: string;
  price: number;
  sale: number;
  soldout: boolean;
  /** 관리자가 숨긴 상품: 목록 · 상세에 안 나오지만 지난 주문에는 남음 */
  hidden?: boolean;
  newIn: boolean;
  /** 최근 30일 판매 순위 */
  rank: number;
  /** 등록순(작을수록 최신) */
  order: number;
  colors: Color[];
  /** 소재 */
  mat: string;
  /** 상세 제목 */
  h: string;
  /** 상세 설명 */
  copy: string;
}

/** 예시 후기 (상품 상세 · 후기 게시판) */
export interface SeedReview { p: string; st: number; w: string; d: string; o: string; b: string; t: string; img: string }

/** 예시 상품 문의 */
export interface SeedQna { id: string; c: string; p: string; t: string; w: string; d: string; s: boolean; done: boolean; q: string; a: string }

/** 공지 · 저널 글 (저널은 img · tag도 있음) */
export interface Notice { id: string; pin?: boolean; t: string; d: string; v: number; body: string[]; img?: string; tag?: string }

// ---------- 저장소(localStorage)에 들어가는 데이터 ----------
export interface CartLine { id: string; color: string; size: string; qty: number; on: boolean }
export interface LineItem { id: string; color: string; size: string; qty: number; unit?: number }

export interface Coupon { id: string; name: string; rate?: number; max?: number; won?: number; min: number; until: string }
export interface PointLog { d: string; t: string; v: number }
export interface Address { name: string; phone: string; zip: string; a1: string; a2: string }

export interface User {
  id: string;
  /** 데모용 해시(평문 저장 방지용, 보안 장치 아님) */
  pw: string;
  name: string;
  phone: string;
  mail: string;
  birth?: string;
  /** 쇼핑 정보(광고) 수신에 동의한 날. 동의하지 않았으면 빈 값 */
  mkt?: string;
  /** 생일 쿠폰을 마지막으로 받은 해 */
  bdayYear?: string;
  joined: string;
  points: number;
  pointLog: PointLog[];
  coupons: Coupon[];
  addr: Address | null;
  /** 관심상품: 옛 데이터에는 없음 */
  wish?: string[];
  /** 로그아웃할 때 넣어 두는 장바구니: 로그인해 있는 동안은 DemoState.cart를 씀 */
  cart?: CartLine[];
}

export interface Sum { list: number; disc: number; pay: number; ship: number; coupon: number; point: number; total: number; earn: number }

export type OrderState = 'pay' | 'ready' | 'ship' | 'done' | 'cancel' | 'return';
export type PayMethod = 'card' | 'bank' | 'phone';

export interface Order {
  no: string;
  date: string;
  user: string | null;
  guestPw?: string | null;
  state: OrderState;
  items: LineItem[];
  sum: Sum;
  pay: PayMethod;
  depositor?: string;
  couponId?: string;
  /** 쓴 쿠폰 원본: 주문을 취소하면 회원에게 돌려줌 */
  coupon?: Coupon;
  buyer: { name: string; phone: string; mail: string };
  ship: Address & { memo: string };
  /** 판매자에게 남긴 요청사항(기장 수선 등) */
  note?: string;
  /** 입금 전에 취소됨: 직접 취소(early) · 입금 기한이 지나 자동 취소(late). 환불할 돈이 없음 */
  unpaid?: 'early' | 'late';
  /** 판매자가 취소했을 때의 이유 */
  sellerCancel?: string;
  /** 택배사와 송장번호 */
  tracking?: string;
  /** 반품 상품을 받아 반품을 마침 */
  returned?: boolean;
  reviewed: boolean;
  /** 구매 확정: 적립금을 받았고 반품할 수 없음 */
  confirmed?: boolean;
  /** 배송 완료일: 이날부터 7일 안에 반품 신청 */
  got?: string;
}

/** 이 브라우저에서 쓴 글 */
export interface UserPost {
  id: string;
  board: 'qna' | 'review';
  pid: string;
  title: string;
  body: string;
  cate: string;
  rating: number;
  opt: string;
  orderNo: string;
  photos: string[];
  secret: boolean;
  pw: string;
  d: string;
  w: string;
}

export interface Checkout { items: LineItem[]; from: 'cart' | 'buy' }

export interface DemoState {
  v: 1;
  /** 예시 장바구니 · 관심상품을 데모 회원 것으로 옮겼는지(없음: 로그인 전 화면에 예시를 넣던 옛 데이터) */
  samplesMoved?: true;
  cart: CartLine[];
  /** 로그인 전에 담은 관심상품: 로그인하면 회원 것으로 옮김 */
  wish: string[];
  users: User[];
  me: string | null;
  orders: Order[];
  posts: UserPost[];
  checkout: Checkout | null;
  savedId: string;
  seq: number;
  /** 관리자가 마지막으로 쓴 시각(ms). 0이나 없음: 로그아웃. 회원 로그인과 따로 */
  admin?: number;
  /** 관리자 로그인을 잇달아 틀린 횟수와 마지막 시각 */
  adminFail?: { n: number; at: number };
  /** 관리자 작업 기록: 최신순. 이름 · 연락처는 넣지 않고 주문번호로 남김 */
  adminLog?: { at: number; t: string }[];
  /** 관리자가 등록하거나 고친 상품 */
  products?: Product[];
  /** 관리자가 쓴 문의 답변: 문의 id → 답변 */
  answers?: Record<string, string>;
}
