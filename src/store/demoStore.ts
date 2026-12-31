/* =========================================================
   ESSAINE 데모 저장소
   장바구니 · 관심상품 · 회원 · 주문 · 게시글 · 관리자가 고친 상품을 이 브라우저(localStorage)에만 저장합니다.
   서버, 실제 결제, 실제 배송은 없습니다.
   React에서는 useDemo() 훅으로 읽고, 바뀌면 구독한 화면이 다시 그려집니다.
   ========================================================= */
import { useSyncExternalStore } from 'react';
import { isSizeOut, PRODUCTS } from '../data/products';
import type {
  CartLine, Checkout, Coupon, DemoState, LineItem, Order, Product, Sum, User, UserPost,
} from '../data/types';
import { STATE_LABEL } from '../lib/labels';
import { daysFrom, hash, maskId, priceOf, won, ymd } from '../lib/format';

const KEY = 'essaine-demo-v1';
export const FREE_SHIP = 50000;
export const SHIP_FEE = 3000;
const GRADES: [string, number][] = [['WELCOME', 0], ['SILVER', 500000], ['GOLD', 1000000]];

/** 기본 상품에 관리자가 등록하거나 고친 상품을 합친 목록. 바뀔 때만 새 배열이 됨 */
let products = PRODUCTS;
const mergeProducts = (edits: Product[] = []) => [
  ...edits.filter(e => !PRODUCTS.some(p => p.id === e.id)),
  ...PRODUCTS.map(p => edits.find(e => e.id === p.id) ?? p),
];
export const byId = (id: string | null | undefined): Product | undefined => products.find(p => p.id === id);
/** 화면에 보이는 상품만 */
export const pickShown = (ids: string[]) => ids.map(byId).filter((p): p is Product => !!p && !p.hidden);
/** 지금 살 수 있는 옵션인지: 품절(사이즈 포함) · 숨김 · 없앤 컬러는 못 삼 */
export const canBuy = (i: { id: string; color: string; size: string }) => {
  const p = byId(i.id);
  return !!p && !isSizeOut(p, i.size) && !p.hidden && p.colors.some(c => c[1] === i.color);
};
export const lineKey = (i: { id: string; color: string; size: string }) => `${i.id}|${i.color}|${i.size}`;

/** 금액 계산 (장바구니 · 주문서 공통). rate는 적립률(%) */
export const calc = (items: { id: string; qty: number }[], { coupon = 0, point = 0, rate = 1 } = {}): Sum => {
  let list = 0;
  let pay = 0;
  items.forEach(i => {
    const p = byId(i.id);
    if (!p) return;
    list += p.price * i.qty;
    pay += priceOf(p) * i.qty;
  });
  const ship = pay === 0 || pay >= FREE_SHIP ? 0 : SHIP_FEE;
  const goods = Math.max(0, pay - coupon - point);
  return { list, disc: list - pay, pay, ship, coupon, point, total: goods + ship, earn: Math.floor((goods * rate) / 100) };
};

/** 아직 쓸 수 있는 쿠폰인지: 기한 마지막 날까지 포함 (주문서 · 마이페이지 공통) */
export const isCouponLive = (c: Coupon) => c.until >= ymd(new Date());

/** 반품할 수 있는 주문인지: 배송 완료 후 7일 안, 구매 확정이나 후기 전 */
export const canReturn = (o: Order) => o.state === 'done' && !o.reviewed && !o.confirmed && !!o.got && o.got >= daysFrom(-7);

/** 구매 확정할 수 있는 주문인지: 배송 완료일이 있는 주문만(없는 옛 예시 주문은 이미 적립됨) */
export const canConfirm = (o: Order) => o.state === 'done' && !!o.got && !o.confirmed;

/** 입금 기한(주문일부터 3일)이 지난 무통장 주문인지 */
const isOverdue = (o: Order) => o.state === 'pay' && o.date < daysFrom(-3);

/** 관리자가 주문을 다음 단계로 넘기는 순서. 배송 준비 → 배송 중은 송장번호가 필요해 shipOrder로 */
export const NEXT_STATE: Partial<Record<Order['state'], Order['state']>> = { pay: 'ready', ship: 'done' };
export const isTrackingNo = (no: string) => /^\d{10,14}$/.test(no);
/** 누구나 쓰는 데모 계정: 비밀번호 변경과 탈퇴를 막아 화면의 로그인 안내가 늘 맞게 함 */
const DEMO = { id: 'demo', pw: hash('demo1234') };
const ADMIN = { id: 'admin', pw: hash('admin1234') };
/** 관리자 화면을 이만큼 쓰지 않으면 자동 로그아웃 */
export const ADMIN_IDLE_MIN = 15;
/** 관리자 로그인을 이만큼 잇달아 틀리면 1분 동안 막음 */
export const ADMIN_TRIES = 5;

/** 쿠폰 할인액: 정률은 10원 단위 내림 후 최대 금액까지, 정액은 그대로 */
export const couponAmt = (c: Coupon | undefined, pay: number) =>
  !c ? 0 : c.rate ? Math.min(c.max!, Math.floor((pay * c.rate) / 1000) * 10) : c.won!;

// ---------- 처음 방문할 때 넣어 두는 예시 데이터 ----------
const orderNo = (date: string, n: number) => `${date.replaceAll('-', '')}-${String(n).padStart(7, '0')}`;
const makeOrder = (daysAgo: number, state: Order['state'], items: LineItem[], extra: Partial<Order> = {}): Order => {
  const date = daysFrom(-daysAgo);
  return {
    no: orderNo(date, 100 + Math.floor(Math.random() * 899)),
    date,
    user: 'demo',
    state,
    items: items.map(i => ({ unit: priceOf(byId(i.id)!), ...i })),
    sum: calc(items),
    pay: 'card',
    buyer: { name: '김소연', phone: '010-1234-5678', mail: 'demo@essaine.example' },
    ship: { name: '김소연', phone: '010-1234-5678', zip: '04700', a1: '서울 성동구 왕십리로', a2: '', memo: '문 앞에 놓아 주세요' },
    reviewed: false,
    ...extra,
  };
};

/** 데모 회원의 예시 장바구니: 로그인하면 장바구니와 주문 화면을 바로 볼 수 있게 */
const demoCart = (): CartLine[] => [
  { id: 'jacket', color: '샌드', size: 'M', qty: 1, on: true },
  { id: 'shirtdress', color: '아이보리', size: 'S', qty: 1, on: true },
];
const DEMO_WISH = ['trench', 'cardigan', 'turtle', 'blouse'];

/** 옛 데이터: 로그인 전에도 보이던 예시 장바구니 · 관심상품을 데모 회원 것으로 옮김. 한 번만 하므로 그 뒤 직접 담은 상품은 그대로 둠 */
const moveSamples = (s: DemoState) => {
  s.users = s.users.map(u => (u.id === DEMO.id ? { ...u, cart: u.cart ?? demoCart(), wish: u.wish ?? DEMO_WISH } : u));
  if (s.samplesMoved) return;
  s.samplesMoved = true;
  s.wish = s.wish.filter(id => !DEMO_WISH.includes(id));
  if (s.me === DEMO.id) return;
  const isSample = (i: LineItem) => demoCart().some(d => lineKey(d) === lineKey(i) && d.qty === i.qty);
  s.cart = s.cart.filter(i => !isSample(i));
  if (s.checkout?.items.some(isSample)) s.checkout = null;
};

const seed = (): DemoState => ({
  v: 1,
  samplesMoved: true,
  cart: [],
  wish: [],
  users: [{
    ...DEMO, name: '김소연', phone: '010-1234-5678', mail: 'demo@essaine.example', joined: daysFrom(-400), bdayYear: ymd(new Date()).slice(0, 4),
    points: 12400,
    pointLog: [
      { d: daysFrom(-16), t: '구매 확정 · 울 캐시미어 라운드 니트', v: 1680 },
      { d: daysFrom(-16), t: '사진 후기 작성', v: 2000 },
      { d: daysFrom(-66), t: '구매 확정 · 울 블렌드 와이드 크림 트라우저', v: 1490 },
      { d: daysFrom(-73), t: '주문 시 사용', v: -3000 },
    ],
    coupons: [
      { id: 'new10', name: '겨울 시즌 쿠폰', rate: 10, max: 30000, min: 0, until: daysFrom(30) },
      { id: 'bday', name: '생일 쿠폰', won: 5000, min: 70000, until: daysFrom(107) },
    ],
    addr: { name: '김소연', phone: '010-1234-5678', zip: '04700', a1: '서울 성동구 왕십리로', a2: '' },
    wish: DEMO_WISH,
    cart: demoCart(),
  }],
  me: null,
  orders: [
    makeOrder(4, 'ship', [{ id: 'jacket', color: '샌드', size: 'M', qty: 1 }], { tracking: 'CJ대한통운 123412341234' }),
    // 주문번호가 겹치지 않게 날짜를 모두 다르게 둠
    makeOrder(5, 'ready', [{ id: 'poplin', color: '아이보리', size: 'S', qty: 2 }]),
    makeOrder(6, 'done', [{ id: 'poplin', color: '차콜', size: 'M', qty: 1 }], { got: daysFrom(-3) }),
    makeOrder(23, 'done', [{ id: 'cashknit', color: '아이보리', size: 'M', qty: 1 }]),
    makeOrder(73, 'done', [{ id: 'trouser', color: '아이보리', size: 'M', qty: 1 }]),
    makeOrder(152, 'done', [{ id: 'shirtdress', color: '오트밀', size: 'S', qty: 1 }], { reviewed: true }),
    // 관리자 화면에서 처리해 볼 비회원 주문
    makeOrder(1, 'pay', [{ id: 'trench', color: '베이지', size: 'M', qty: 1 }], {
      user: null, pay: 'bank', depositor: '박지우',
      buyer: { name: '박지우', phone: '010-0000-0001', mail: 'guest1@essaine.example' },
      ship: { name: '박지우', phone: '010-0000-0001', zip: '06000', a1: '서울 강남구 압구정로', a2: '', memo: '배송 전에 연락 주세요' },
    }),
    makeOrder(2, 'ready', [{ id: 'cable', color: '오트밀', size: 'S', qty: 1 }, { id: 'wide', color: '그레이', size: 'S', qty: 1 }], {
      user: null, pay: 'phone',
      buyer: { name: '이하은', phone: '010-0000-0002', mail: 'guest2@essaine.example' },
      ship: { name: '이하은', phone: '010-0000-0002', zip: '48000', a1: '부산 해운대구 센텀중앙로', a2: '', memo: '' },
    }),
  ],
  posts: [],
  checkout: null,
  savedId: '',
  seq: 1,
});

// ---------- 읽기 · 쓰기 · 구독 ----------
/** 마지막 저장이 실패했는지(저장 공간 부족 · 차단): 화면 위에 경고를 띄움 */
let unsaved = false;
const load = (): DemoState => {
  unsaved = false;
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as DemoState | null;
    if (s && s.v === 1) {
      products = mergeProducts(s.products);
      s.users = s.users.map(u => (u.id === DEMO.id ? { ...u, pw: DEMO.pw } : u)); // 옛 데이터: 바꾼 비밀번호는 되돌림
      moveSamples(s);
      return s;
    }
  } catch { /* 깨진 데이터는 새로 만듦 */ }
  products = PRODUCTS;
  const s = seed();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { unsaved = true; }
  return s;
};

let S: DemoState = load();
let version = 0;
const listeners = new Set<() => void>();

/** 바꾼 내용을 저장하고 구독한 화면에 알림. 저장 공간이 모자라면 예외를 그대로 던짐(사진 글 등록 시 안내용) */
const commit = (strict = false) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    unsaved = false;
  } catch (e) {
    if (strict) throw e;
    unsaved = true;
  }
  version++;
  listeners.forEach(l => l());
};

// 다른 탭에서 바꾸면 이 탭도 따라감
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    S = load();
    version++;
    listeners.forEach(l => l());
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const currentUser = (): User | null => S.users.find(u => u.id === S.me) || null;
const wishIds = () => currentUser()?.wish ?? S.wish;
/** 생일 달이면 생일 쿠폰을 한 해에 한 번 줌. 그달 마지막 날까지 */
const withBirthday = (u: User): User => {
  const now = new Date();
  const [year, month] = ymd(now).split('-');
  if (u.birth?.slice(5, 7) !== month || u.bdayYear === year) return u;
  const until = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  return { ...u, bdayYear: year, coupons: [...u.coupons, { id: `bday-${year}`, name: '생일 쿠폰', won: 5000, min: 70000, until }] };
};
/** 로그아웃 처리: 장바구니를 회원 것으로 넣어 두고 화면에서는 비움 */
const exit = () => {
  if (!S.me) return;
  S.users = S.users.map(u => (u.id === S.me ? { ...u, cart: S.cart } : u));
  S.cart = [];
  S.checkout = null;
  S.me = null;
};
/** 두 장바구니를 합침: 같은 옵션은 한 줄로, 수량은 많은 쪽 */
const mergeCart = (a: CartLine[], b: CartLine[]): CartLine[] => [
  ...a.map(l => ({ ...l, qty: Math.max(l.qty, b.find(x => lineKey(x) === lineKey(l))?.qty ?? 0) })),
  ...b.filter(l => !a.some(x => lineKey(x) === lineKey(l))),
];
/** 로그인 처리: 로그인 전에 담은 관심상품과 장바구니를 회원 것에 합침 */
const enter = (id: string) => {
  exit(); // 다른 회원으로 로그인해 있었다면 그 장바구니가 섞이지 않게
  S.cart = mergeCart(S.cart, S.users.find(u => u.id === id)?.cart ?? []);
  S.users = S.users.map(u => (u.id === id ? withBirthday({ ...u, wish: [...new Set([...S.wish, ...(u.wish ?? [])])] }) : u));
  S.wish = [];
  S.me = id;
  commit();
};

/** 주문을 취소 · 반품으로 바꾸고, 회원이 쓴 적립금과 쿠폰을 돌려줌 */
const undoOrder = (o: Order, state: 'cancel' | 'return', extra: Partial<Order> = {}) => {
  S.orders = S.orders.map(x => (x.no === o.no ? { ...x, state, ...(o.state === 'pay' && { unpaid: 'early' as const }), ...extra } : x));
  if (o.user && o.sum.point) {
    S.users = S.users.map(u => (u.id === o.user
      ? { ...u, points: u.points + o.sum.point, pointLog: [{ d: ymd(new Date()), t: state === 'return' ? '반품으로 돌려받음' : '주문 취소로 돌려받음', v: o.sum.point }, ...u.pointLog] }
      : u));
  }
  const c = o.coupon;
  if (o.user && c) {
    S.users = S.users.map(u => (u.id === o.user && !u.coupons.some(x => x.id === c.id) ? { ...u, coupons: [...u.coupons, c] } : u));
  }
  commit();
};

const adminOn = () => !!S.admin && Date.now() - S.admin < ADMIN_IDLE_MIN * 60_000;
const adminLocked = () => (S.adminFail?.n ?? 0) >= ADMIN_TRIES && Date.now() - S.adminFail!.at < 60_000;
/** shortcut: 최근 200건만 이 브라우저에 남김, 실제 서비스는 고칠 수 없는 서버 기록으로 */
const record = (t: string) => { S.adminLog = [{ at: Date.now(), t }, ...(S.adminLog ?? [])].slice(0, 200); };

/** 날짜가 지나 바뀌는 것: 입금 기한이 지난 주문 취소, 로그인해 둔 회원의 생일 쿠폰.
    shortcut: 사이트를 열 때만 확인, 며칠씩 켜 둔 탭까지 맞춰야 하면 타이머로 */
const catchUp = () => {
  S.orders.filter(isOverdue).forEach(o => undoOrder(o, 'cancel', { unpaid: 'late' }));
  const me = currentUser();
  if (me && withBirthday(me) !== me) {
    S.users = S.users.map(u => (u.id === S.me ? withBirthday(u) : u));
    commit();
  }
};
catchUp();

// ---------- 외부에서 쓰는 API ----------
export const demo = {
  get state(): Readonly<DemoState> { return S; },
  unsaved: () => unsaved,
  catchUp,

  // ---- 상품 ----
  /** 쇼핑몰에 보이는 상품 */
  products: () => products.filter(p => !p.hidden),

  // ---- 장바구니 ----
  cart: (): CartLine[] => S.cart.filter(i => byId(i.id)),
  cartCount: () => S.cart.filter(i => byId(i.id)).length,
  /** 담음. 한 옵션이 9개를 넘어 9개로 맞췄으면 true */
  cartAdd(items: LineItem[]) {
    let over = false;
    items.forEach(it => {
      const hit = S.cart.find(c => lineKey(c) === lineKey(it));
      if ((hit?.qty ?? 0) + it.qty > 9) over = true;
      if (hit) {
        hit.qty = Math.min(9, hit.qty + it.qty);
        hit.on = true;
      } else {
        S.cart.unshift({ id: it.id, color: it.color, size: it.size, qty: Math.min(9, it.qty), on: true });
      }
    });
    commit();
    return over;
  },
  cartSet(key: string, patch: Partial<Pick<CartLine, 'qty' | 'on'>>) {
    S.cart = S.cart.map(c => (lineKey(c) === key ? { ...c, ...patch } : c));
    commit();
  },
  /** 담은 상품의 옵션을 바꿈. 같은 옵션이 이미 있으면 하나로 합침(9개를 넘어 9개로 맞췄으면 'over') */
  cartOption(key: string, color: string, size: string): boolean | 'over' {
    const cur = S.cart.find(c => lineKey(c) === key);
    if (!cur) return false;
    const next = { ...cur, color, size };
    if (lineKey(next) === key || !canBuy(next)) return false;
    const same = S.cart.find(c => lineKey(c) === lineKey(next));
    if (same) next.qty = Math.min(9, cur.qty + same.qty);
    S.cart = S.cart.filter(c => c !== same).map(c => (c === cur ? next : c));
    commit();
    return same && cur.qty + same.qty > 9 ? 'over' : true;
  },
  cartSetAll(on: boolean) {
    S.cart = S.cart.map(c => ({ ...c, on }));
    commit();
  },
  cartRemove(keys: string[]) {
    S.cart = S.cart.filter(c => !keys.includes(lineKey(c)));
    commit();
  },

  // ---- 관심상품 ----
  isWish: (id: string) => wishIds().includes(id),
  wish: () => pickShown(wishIds()).map(p => p.id),
  toggleWish(id: string) {
    const ids = wishIds();
    const on = !ids.includes(id);
    const wish = on ? [id, ...ids] : ids.filter(x => x !== id);
    if (S.me) S.users = S.users.map(u => (u.id === S.me ? { ...u, wish } : u));
    else S.wish = wish;
    commit();
    return on;
  },

  // ---- 회원 ----
  user: currentUser,
  findUser: (fn: (u: User) => boolean) => S.users.find(fn) || null,
  login(id: string, pw: string) {
    const u = S.users.find(x => x.id === id && x.pw === hash(pw));
    if (!u) return null;
    enter(u.id);
    return u;
  },
  logout() {
    exit();
    commit();
  },
  setSavedId(id: string) {
    S.savedId = id;
    commit();
  },
  join(data: { id: string; pw: string; name: string; phone: string; mail: string; birth?: string; mkt?: string }) {
    const u: User = {
      id: data.id, pw: hash(data.pw), name: data.name, phone: data.phone, mail: data.mail, birth: data.birth || '', mkt: data.mkt || '', joined: ymd(new Date()),
      points: 0, pointLog: [],
      coupons: [{ id: 'new10', name: '신규 회원 첫 구매 쿠폰', rate: 10, max: 30000, min: 0, until: daysFrom(30) }],
      addr: null,
    };
    S.users = [...S.users, u];
    enter(u.id);
    return u;
  },
  setPassword(id: string, pw: string) {
    if (id === DEMO.id) return;
    S.users = S.users.map(u => (u.id === id ? { ...u, pw: hash(pw) } : u));
    commit();
  },
  /** 마이페이지에서 바꿀 때: 지금 비밀번호가 맞아야 함. 못 하면 이유를 돌려줌 */
  changePassword(cur: string, pw: string) {
    const u = currentUser();
    if (!u || u.pw !== hash(cur)) return '비밀번호가 맞지 않습니다.';
    if (u.id === DEMO.id) return '데모 계정의 비밀번호는 바꿀 수 없습니다. 새로 가입한 계정으로 해 보세요.';
    demo.setPassword(u.id, pw);
    return '';
  },
  /** 회원 탈퇴: 회원 정보와 주문을 지움(같은 아이디로 다시 가입한 사람이 볼 수 없게). 못 하면 이유를 돌려줌 */
  leave(pw: string) {
    const u = currentUser();
    if (!u || u.pw !== hash(pw)) return '비밀번호가 맞지 않습니다.';
    if (u.id === DEMO.id) return '데모 계정은 탈퇴할 수 없습니다. 새로 가입한 계정으로 해 보세요.';
    if (demo.myOrders().some(o => ['pay', 'ready', 'ship'].includes(o.state) || (o.state === 'return' && !o.returned))) return '진행 중인 주문이나 반품이 있어 탈퇴할 수 없습니다. 배송이나 반품이 끝나거나 주문을 취소한 뒤 다시 해 주세요.';
    S.users = S.users.filter(x => x.id !== u.id);
    S.orders = S.orders.filter(o => o.user !== u.id);
    if (S.savedId === u.id) S.savedId = '';
    exit();
    commit();
    return '';
  },
  updateUser(patch: Partial<User>) {
    S.users = S.users.map(u => (u.id === S.me ? withBirthday({ ...u, ...patch }) : u));
    commit();
  },
  grade(u: User) {
    // 입금 전(pay) · 취소 · 반품은 구매 금액에서 뺌
    const spent = S.orders.filter(o => o.user === u.id && !['pay', 'cancel', 'return'].includes(o.state)).reduce((s, o) => s + o.sum.total, 0);
    let i = GRADES.length - 1;
    while (i > 0 && spent < GRADES[i][1]) i--;
    return { name: GRADES[i][0], spent, next: GRADES[i + 1] || null };
  },
  /** 지금 회원의 적립률(%): GOLD는 3, 나머지와 비회원은 1 */
  earnRate(): number {
    const u = currentUser();
    return u && demo.grade(u).name === 'GOLD' ? 3 : 1;
  },

  // ---- 주문 ----
  setCheckout(items: LineItem[], from: Checkout['from']) {
    S.checkout = { items, from };
    commit();
  },
  checkout: () => S.checkout,
  /** 주문서가 이미 비었으면(방금 주문함) null: 결제 버튼을 두 번 눌러도 주문 · 차감은 한 번. 그사이 품절된 상품이 있어도 null */
  placeOrder(o: Omit<Order, 'no' | 'date' | 'state' | 'reviewed'>) {
    if (!S.checkout || !o.items.every(canBuy)) return null;
    const date = ymd(new Date());
    const u = currentUser();
    const order: Order = {
      ...o,
      coupon: o.couponId ? u?.coupons.find(c => c.id === o.couponId) : undefined,
      no: orderNo(date, 1000 + S.seq++ * 7 + Math.floor(Math.random() * 7)),
      date,
      state: o.pay === 'bank' ? 'pay' : 'ready',
      reviewed: false,
    };
    S.orders = [order, ...S.orders];
    if (u) {
      const next: User = { ...u, coupons: o.couponId ? u.coupons.filter(c => c.id !== o.couponId) : u.coupons };
      if (o.sum.point) {
        next.points -= o.sum.point;
        next.pointLog = [{ d: date, t: '주문 시 사용', v: -o.sum.point }, ...u.pointLog];
      }
      S.users = S.users.map(x => (x.id === u.id ? next : x));
    }
    if (S.checkout?.from === 'cart') {
      const keys = o.items.map(lineKey);
      S.cart = S.cart.filter(c => !keys.includes(lineKey(c)));
    }
    S.checkout = null;
    commit();
    return order;
  },
  order: (no: string | null) => S.orders.find(o => o.no === no) || null,
  myOrders: () => S.orders.filter(o => o.user && o.user === S.me),
  /** 로그인한 회원 본인의 주문만: 주소로 받은 주문번호는 order()가 아니라 이걸로 찾음 */
  myOrder: (no: string | null) => demo.myOrders().find(o => o.no === no) || null,
  /** 이 주문에서 아직 후기를 쓸 수 있는 상품: 숨긴 상품은 뺌. 후기 기록 없이 reviewed인 옛 예시 주문은 다 쓴 것으로 봄 */
  toReview(o: Order): LineItem[] {
    const done = S.posts.filter(p => p.board === 'review' && p.orderNo === o.no).map(p => p.pid);
    if (o.state !== 'done' || (o.reviewed && !done.length)) return [];
    return o.items.filter((i, n) => !done.includes(i.id) && !byId(i.id)?.hidden && o.items.findIndex(x => x.id === i.id) === n);
  },
  /** 구매 확정: 배송 완료된 내 주문에 적립금을 한 번 줌 */
  confirmOrder(no: string) {
    const o = demo.myOrder(no);
    if (!o || !canConfirm(o)) return false;
    const t = `구매 확정 · ${byId(o.items[0].id)?.name ?? '상품'}${o.items.length > 1 ? ` 외 ${o.items.length - 1}건` : ''}`;
    S.orders = S.orders.map(x => (x.no === no ? { ...x, confirmed: true } : x));
    S.users = S.users.map(u => (u.id === o.user
      ? { ...u, points: u.points + o.sum.earn, pointLog: [{ d: ymd(new Date()), t, v: o.sum.earn }, ...u.pointLog] }
      : u));
    commit();
    return true;
  },
  /** 주문 취소(배송 전)나 반품 신청(배송 완료 후 7일 안): 쓴 적립금과 쿠폰을 돌려줌. 비회원 주문은 주문 비밀번호(해시)가 맞아야 함 */
  cancelOrder(no: string, guestPw?: string | null) {
    const o = demo.myOrder(no) || S.orders.find(x => x.no === no && !x.user && !!x.guestPw && x.guestPw === guestPw);
    if (!o) return false;
    const back = canReturn(o);
    if (!back && !['pay', 'ready'].includes(o.state)) return false;
    undoOrder(o, back ? 'return' : 'cancel');
    return true;
  },

  // ---- 게시글 ----
  posts: (board?: UserPost['board']) => S.posts.filter(p => !board || p.board === board),
  post: (id: string | null) => S.posts.find(p => p.id === id) || null,
  /** 저장 공간이 모자라면 예외를 던집니다(사진이 큰 경우). */
  addPost(p: Omit<UserPost, 'id' | 'd' | 'w'>) {
    const before = JSON.stringify(S);
    const post: UserPost = { id: 'u' + Date.now().toString(36), d: ymd(new Date()), w: S.me ? maskId(S.me) : '비회원', ...p };
    S.posts = [post, ...S.posts];
    const u = currentUser();
    // 적립은 배송 완료된 내 주문에서 쓴 후기만, 주문 하나에 한 번
    const paid = post.board === 'review' && u
      && S.orders.find(o => o.no === post.orderNo && o.user === u.id && o.state === 'done' && !o.reviewed);
    if (u && paid) {
      const photo = post.photos.length > 0;
      const v = photo ? 2000 : 500;
      S.users = S.users.map(x => (x.id === u.id
        ? { ...x, points: x.points + v, pointLog: [{ d: post.d, t: photo ? '사진 후기 작성' : '후기 작성', v }, ...x.pointLog] }
        : x));
      S.orders = S.orders.map(o => (o.no === paid.no ? { ...o, reviewed: true } : o));
    }
    try {
      commit(true);
    } catch (e) {
      S = JSON.parse(before) as DemoState;
      throw e;
    }
    return post;
  },

  answers: () => S.answers ?? {},

  // ---- 관리자: 모두 관리자 로그인을 확인. 데모라 브라우저 안의 검사일 뿐, 실제 서비스는 서버에서 확인해야 함 ----
  isAdmin: adminOn,
  /** 오래 쓰지 않아 로그아웃된 상태인지 */
  adminExpired: () => !!S.admin && !adminOn(),
  adminLocked,
  adminLogin(id: string, pw: string) {
    if (adminLocked()) return false;
    const ok = id === ADMIN.id && hash(pw) === ADMIN.pw;
    const n = S.adminFail?.n ?? 0;
    S.adminFail = ok ? undefined : { n: n >= ADMIN_TRIES ? 1 : n + 1, at: Date.now() }; // 막힌 시간이 지났으면 다시 셈
    if (ok) S.admin = Date.now();
    record(ok ? '로그인' : `로그인 실패${adminLocked() ? ' · 1분 동안 막음' : ''}`);
    commit();
    return ok;
  },
  adminLogout() {
    if (adminOn()) record('로그아웃');
    S.admin = 0;
    commit();
  },
  /** 쓰고 있음을 표시. 저장은 1분에 한 번만 */
  adminTouch() {
    if (!adminOn() || Date.now() - S.admin! < 60_000) return;
    S.admin = Date.now();
    commit();
  },
  adminLog: () => (adminOn() ? S.adminLog ?? [] : []),
  /** 주문의 연락처 · 주소를 펼쳐 봄: 누가 봤는지 확인할 수 있게 기록 */
  adminReveal(no: string) {
    if (!adminOn()) return false;
    record(`개인정보 보기 · 주문 ${no}`);
    commit();
    return true;
  },
  allOrders: () => (adminOn() ? [...S.orders].sort((a, b) => b.no.localeCompare(a.no)) : []),
  allProducts: () => (adminOn() ? products : []),
  /** 입금 대기 → 배송 준비, 배송 중 → 배송 완료. from: 화면에서 본 상태(그사이 바뀌었으면 넘기지 않음) */
  advanceOrder(no: string, from: Order['state']) {
    const o = S.orders.find(x => x.no === no);
    const next = NEXT_STATE[from];
    if (!adminOn() || !o || o.state !== from || !next) return null;
    S.orders = S.orders.map(x => (x.no === no ? { ...x, state: next, ...(next === 'done' && { got: ymd(new Date()) }) } : x));
    record(`주문 ${no} · ${STATE_LABEL[from]} → ${STATE_LABEL[next]}`);
    commit();
    return next;
  },
  /** 배송 준비 → 배송 중(송장번호 필요). 이미 배송 중이면 송장번호만 고침 */
  shipOrder(no: string, courier: string, num: string) {
    const o = S.orders.find(x => x.no === no);
    if (!adminOn() || !o || !['ready', 'ship'].includes(o.state) || !isTrackingNo(num)) return false;
    S.orders = S.orders.map(x => (x.no === no ? { ...x, state: 'ship', tracking: `${courier} ${num}` } : x));
    record(`주문 ${no} · ${o.state === 'ready' ? '배송 준비 → 배송 중' : '송장번호 수정'}`);
    commit();
    return true;
  },
  /** 돌아온 상품을 확인하고 반품을 마침 */
  finishReturn(no: string) {
    const o = S.orders.find(x => x.no === no);
    if (!adminOn() || !o || o.state !== 'return' || o.returned) return false;
    S.orders = S.orders.map(x => (x.no === no ? { ...x, returned: true } : x));
    record(`주문 ${no} · 반품 신청 → 반품 완료`);
    commit();
    return true;
  },
  /** 배송 전 주문을 판매자가 취소. 이유는 손님에게도 보임 */
  adminCancel(no: string, reason: string) {
    const o = S.orders.find(x => x.no === no);
    if (!adminOn() || !o || !['pay', 'ready'].includes(o.state)) return false;
    record(`주문 ${no} · 취소(${reason})`);
    undoOrder(o, 'cancel', { sellerCancel: reason });
    return true;
  },
  /** 상품 등록 · 수정. 저장 공간이 모자라면(사진) 예외를 던짐 */
  saveProduct(p: Product) {
    if (!adminOn()) return false;
    const old = byId(p.id);
    const before = S.products;
    S.products = [p, ...(before ?? []).filter(x => x.id !== p.id)];
    products = mergeProducts(S.products);
    try {
      commit(true);
    } catch (e) {
      S.products = before;
      products = mergeProducts(before);
      throw e;
    }
    const price = old && priceOf(old) !== priceOf(p) ? `${won(priceOf(old))} → ${won(priceOf(p))}` : won(priceOf(p));
    record(`상품 ${old ? '수정' : '등록'} · ${p.name} · ${price}${p.hidden ? ' · 숨김' : p.soldout ? ' · 품절' : ''}`);
    commit();
    return true;
  },
  saveAnswer(id: string, text: string) {
    if (!adminOn() || !text.trim()) return false;
    record(`문의 답변 ${S.answers?.[id] ? '수정' : '등록'} · ${id}`);
    S.answers = { ...S.answers, [id]: text.trim() };
    commit();
    return true;
  },

  // ---- 처음으로 ----
  reset() {
    try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
    S = load();
    commit();
  },
};

export type Demo = typeof demo;

/** 저장소를 구독하는 훅: 데이터가 바뀌면 이 훅을 쓴 컴포넌트가 다시 그려집니다. */
export const useDemo = (): Demo => {
  useSyncExternalStore(subscribe, () => version, () => version);
  return demo;
};
