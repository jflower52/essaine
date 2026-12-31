// 금액 계산 테스트: npm test
import { describe, expect, test, vi } from 'vitest';
import { byId, calc, canReturn, couponAmt, demo } from './demoStore';
import { safeNext } from '../lib/routes';
import { searchProducts } from '../lib/search';
import { pwRules } from '../components/Field';
import { cancelNote, stateOf } from '../lib/labels';
import { hash, isOver14, monthsAgo, ymd } from '../lib/format';

describe('calc', () => {
  test('할인가 상품: 정가·할인·적립금(1%)', () => {
    // shirtdress 정가 179,000 → 할인가 143,200
    expect(calc([{ id: 'shirtdress', qty: 2 }])).toEqual({
      list: 358000, disc: 71600, pay: 286400, ship: 0, coupon: 0, point: 0, total: 286400, earn: 2864,
    });
  });

  test('쿠폰과 적립금은 상품 금액에서 빼고, 적립은 뺀 금액 기준', () => {
    const s = calc([{ id: 'jacket', qty: 1 }], { coupon: 23900, point: 5000 });
    expect(s.total).toBe(239000 - 23900 - 5000);
    expect(s.earn).toBe(2101);
  });

  test('쿠폰+적립금이 상품 금액보다 커도 0원 아래로 내려가지 않음', () => {
    const s = calc([{ id: 'blouse', qty: 1 }], { coupon: 90000, point: 20000 });
    expect(s.total).toBe(0);
    expect(s.earn).toBe(0);
  });

  test('빈 주문과 없는 상품은 0원, 배송비 없음', () => {
    expect(calc([]).total).toBe(0);
    expect(calc([{ id: 'nope', qty: 3 }])).toMatchObject({ pay: 0, ship: 0, total: 0 });
  });
});

describe('couponAmt', () => {
  const rate10 = { id: 'new10', name: '10%', rate: 10, max: 30000, min: 0, until: '2099-12-31' };
  const won5000 = { id: 'bday', name: '5천원', won: 5000, min: 70000, until: '2099-12-31' };

  test('정률: 10원 단위 내림', () => {
    expect(couponAmt(rate10, 239000)).toBe(23900);
    expect(couponAmt(rate10, 12345)).toBe(1230);
  });

  test('정률: 최대 할인 금액에서 멈춤', () => {
    expect(couponAmt(rate10, 400000)).toBe(30000);
  });

  test('정액 쿠폰과 쿠폰 없음', () => {
    expect(couponAmt(won5000, 100000)).toBe(5000);
    expect(couponAmt(undefined, 100000)).toBe(0);
  });
});

describe('후기 적립금', () => {
  // 테스트는 Node에서 돌아 브라우저 저장 공간이 없음: 메모리로 대신
  const mem = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) });

  const review = (orderNo: string) => demo.addPost({
    board: 'review', pid: 'cashknit', title: '후기', body: '후기 내용입니다', cate: '', rating: 5, opt: '', orderNo, photos: ['x'], secret: false, pw: '',
  });
  const setup = () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const done = demo.myOrders().find(o => o.state === 'done' && !o.reviewed)!;
    const ship = demo.myOrders().find(o => o.state === 'ship')!;
    return { done, ship, points: () => demo.user()!.points };
  };

  test('배송 완료된 내 주문에서 쓴 사진 후기: 2,000원, 주문당 한 번', () => {
    const { done, points } = setup();
    const p0 = points();
    review(done.no);
    expect(points()).toBe(p0 + 2000);
    expect(demo.order(done.no)!.reviewed).toBe(true);
    review(done.no);
    expect(points()).toBe(p0 + 2000);
  });

  test('주문 없이 쓴 후기, 배송 중인 주문의 후기는 적립 없음', () => {
    const { ship, points } = setup();
    const p0 = points();
    review('');
    review(ship.no);
    expect(points()).toBe(p0);
  });
});

describe('결제 두 번 누름', () => {
  test('같은 주문서로 두 번 결제해도 주문 · 적립금 차감은 한 번', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const u = demo.user()!;
    const n0 = demo.myOrders().length;
    const items = [{ id: 'trench', color: '베이지', size: 'M', qty: 1, unit: 329000 }];
    demo.setCheckout(items, 'buy');
    const o = {
      user: u.id, guestPw: null, items, sum: calc(items, { point: u.points }), pay: 'card' as const, depositor: '', couponId: '',
      buyer: { name: u.name, phone: u.phone, mail: u.mail }, ship: { name: u.name, phone: u.phone, zip: '04524', a1: '서울 중구 세종대로', a2: '', memo: '' },
    };
    expect(demo.placeOrder(o)).not.toBeNull();
    expect(demo.placeOrder(o)).toBeNull();
    expect(demo.myOrders().length).toBe(n0 + 1);
    expect(demo.user()!.points).toBe(0);
  });
});

describe('적립률 · 반품', () => {
  test('GOLD가 되면 3%, 그 전에는 1%', () => {
    demo.reset();
    expect(demo.earnRate()).toBe(1);
    demo.login('demo', 'demo1234');
    expect(demo.grade(demo.user()!).name).toBe('SILVER');
    expect(demo.earnRate()).toBe(1);
    const items = [{ id: 'trench', color: '베이지', size: 'M', qty: 1 }];
    const a = { name: '김소연', phone: '010-1234-5678' };
    demo.setCheckout(items, 'buy');
    demo.placeOrder({ user: 'demo', items, sum: calc(items), pay: 'card', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } });
    expect(demo.earnRate()).toBe(3);
    expect(calc(items, { rate: 3 }).earn).toBe(9870);
  });

  test('배송 완료 7일 안의 주문만 반품되고, 구매 금액에서 빠짐', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const spent = () => demo.grade(demo.user()!).spent;
    const s0 = spent();
    const [ok, old] = demo.myOrders().filter(o => o.state === 'done' && !o.reviewed);
    expect(demo.cancelOrder(old.no)).toBe(false);
    expect(demo.cancelOrder(ok.no)).toBe(true);
    expect(demo.order(ok.no)!.state).toBe('return');
    expect(spent()).toBe(s0 - ok.sum.total);
    expect(demo.cancelOrder(ok.no)).toBe(false);
  });
});

describe('구매 확정 · 입금 대기', () => {
  test('배송 완료된 내 주문만 한 번 확정되고, 확정하면 반품할 수 없음', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const [done, old] = demo.myOrders().filter(o => o.state === 'done');
    const ship = demo.myOrders().find(o => o.state === 'ship')!;
    const p0 = demo.user()!.points;
    expect(demo.confirmOrder(ship.no)).toBe(false);
    expect(demo.confirmOrder(old.no)).toBe(false);
    expect(demo.confirmOrder(done.no)).toBe(true);
    expect(demo.confirmOrder(done.no)).toBe(false);
    expect(demo.user()!.points).toBe(p0 + done.sum.earn);
    expect(demo.cancelOrder(done.no)).toBe(false);
  });

  test('입금 전 주문은 등급에 넣지 않음', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const items = [{ id: 'trench', color: '베이지', size: 'M', qty: 2 }];
    const a = { name: '김소연', phone: '010-1234-5678' };
    demo.setCheckout(items, 'buy');
    demo.placeOrder({ user: 'demo', items, sum: calc(items), pay: 'bank', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } });
    expect(demo.grade(demo.user()!).name).toBe('SILVER');
  });
});

test('만 14세 이상: 14번째 생일부터', () => {
  const y = new Date().getFullYear() - 14;
  const md = new Date().toLocaleDateString('sv-SE').slice(4);
  expect(isOver14(y + md)).toBe(true);
  expect(isOver14(`${y + 1}${md}`)).toBe(false);
});

test('n개월 전: 그 달에 없는 날짜는 말일로', () => {
  const ago = (n: number, now: string) => ymd(monthsAgo(n, new Date(`${now}T15:00`)));
  expect(ago(1, '2026-12-31')).toBe('2026-11-30');
  expect(ago(1, '2027-03-31')).toBe('2027-02-28');
  expect(ago(3, '2027-01-15')).toBe('2026-10-15');
  expect(ago(12, '2028-02-29')).toBe('2027-02-28');
});

test('검색: 흔히 쓰는 다른 말로도 같은 상품을 찾음', () => {
  demo.reset();
  const ids = (q: string) => searchProducts(demo.products(), q).map(p => p.id);
  expect(ids('자켓')).toEqual(ids('재킷'));
  expect(ids('가디건')).toEqual(ids('카디건'));
  expect(ids('바지')).toEqual(ids('하의'));
  for (const q of ['블랙', '흰색', '면', '팬츠', 'COAT', '면 셔츠']) expect(ids(q).length).toBeGreaterThan(0);
  expect(ids('없는말')).toEqual([]);
  expect(ids(' ')).toEqual([]);
});

test('비밀번호 조건: 앞뒤나 가운데 공백은 안 됨', () => {
  const ok = (pw: string) => Object.values(pwRules(pw, 'user1')).every(Boolean);
  expect(ok('abcd1234')).toBe(true);
  expect(ok('abcd1234 ')).toBe(false);
  expect(ok('abcd 1234')).toBe(false);
});

test('옛 데이터: 로그인 전에 보이던 예시는 데모 회원에게 옮기고, 직접 담은 상품은 남김', async () => {
  const jacket = { id: 'jacket', color: '샌드', size: 'M', qty: 1, on: true };
  const dress = { id: 'shirtdress', color: '아이보리', size: 'S', qty: 1, on: true };
  const mine = { id: 'poplin', color: '차콜', size: 'M', qty: 1, on: true };
  const reopen = async () => { vi.resetModules(); return (await import('./demoStore')).demo; };
  demo.reset();
  const { samplesMoved: _, ...old } = structuredClone(demo.state);
  const users = old.users.map(({ cart: _c, wish: _w, ...u }) => u);
  localStorage.setItem('essaine-demo-v1', JSON.stringify({ ...old, users, cart: [mine, jacket, dress], wish: ['cable', 'trench', 'cardigan', 'turtle', 'blouse'], checkout: { items: [jacket], from: 'cart' } }));
  const d = await reopen();
  expect(d.cart()).toEqual([mine]);
  expect(d.wish()).toEqual(['cable']);
  expect(d.checkout()).toBeNull();
  d.cartAdd([jacket]); // 정리한 뒤 손님이 직접 담으면 다시 열어도 남음
  expect((await reopen()).cartCount()).toBe(2);
  const e = await reopen();
  e.login('demo', 'demo1234');
  expect(e.cart().map(i => i.id).sort()).toEqual(['jacket', 'poplin', 'shirtdress']);
  expect(e.wish()).toHaveLength(5);
  demo.reset();
});

test('장바구니: 처음에는 비어 있고, 예시는 데모 회원에게만 보임', () => {
  demo.reset();
  const lines = () => demo.cart().map(c => `${c.id}/${c.qty}`);
  expect(lines()).toEqual([]);
  demo.cartAdd([{ id: 'jacket', color: '샌드', size: 'M', qty: 3 }, { id: 'trench', color: '베이지', size: 'M', qty: 1 }]);
  demo.login('demo', 'demo1234');
  expect(lines()).toEqual(['trench/1', 'jacket/3', 'shirtdress/1']); // 로그인 전에 담은 것과 합침
  demo.cartRemove(['shirtdress|아이보리|S']);
  demo.logout();
  expect(lines()).toEqual([]);
  demo.join({ id: 'cartuser', pw: 'abcd1234!', name: '새회원', phone: '010-0000-0000', mail: 'a@b.example' });
  expect(lines()).toEqual([]);
  demo.login('demo', 'demo1234');
  expect(lines()).toEqual(['trench/1', 'jacket/3']); // 지운 예시는 다시 생기지 않음
});

describe('관심상품', () => {
  test('회원마다 따로이고, 로그인 전에 담은 것은 로그인한 회원에게 옮겨짐', () => {
    demo.reset();
    expect(demo.wish()).toEqual([]);
    demo.toggleWish('jacket');
    demo.join({ id: 'other1', pw: 'abcd1234!', name: '다른회원', phone: '010-0000-0000', mail: 'a@b.example' });
    expect(demo.wish()).toEqual(['jacket']);
    demo.logout();
    expect(demo.wish()).toEqual([]);
    demo.login('demo', 'demo1234');
    expect(demo.wish()).toEqual(['trench', 'cardigan', 'turtle', 'blouse']);
    demo.toggleWish('trench');
    expect(demo.isWish('trench')).toBe(false);
  });
});

describe('관리자', () => {
  const trenchLine = { id: 'trench', color: '베이지', size: 'M', qty: 1 };
  const guest = (items = [trenchLine]) => ({
    user: null, items, sum: calc(items), pay: 'bank' as const,
    buyer: { name: '손님', phone: '010-0000-0000', mail: 'a@b.example' },
    ship: { name: '손님', phone: '010-0000-0000', zip: '04700', a1: '서울 성동구', a2: '', memo: '' },
  });

  test('로그인하지 않으면 주문 · 상품 · 답변을 보거나 바꿀 수 없음', () => {
    demo.reset();
    const o = demo.state.orders.find(x => x.state === 'pay')!;
    expect(demo.adminLogin('admin', 'wrong')).toBe(false);
    expect(demo.allOrders()).toEqual([]);
    expect(demo.advanceOrder(o.no, 'pay')).toBeNull();
    expect(demo.adminCancel(o.no, '고객 요청')).toBe(false);
    expect(demo.saveProduct({ ...byId('trench')!, price: 1000 })).toBe(false);
    expect(demo.saveAnswer('q3', '답변')).toBe(false);
    expect(byId('trench')!.price).toBe(329000);
  });

  test('주문은 한 단계씩만 넘어가고, 배송 완료하면 그날부터 반품할 수 있음', () => {
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    const { no } = demo.state.orders.find(x => x.state === 'pay')!;
    expect(demo.advanceOrder(no, 'pay')).toBe('ready');
    expect(demo.advanceOrder(no, 'pay')).toBeNull(); // 두 번 눌러도 한 단계만
    expect(demo.advanceOrder(no, 'ready')).toBeNull(); // 송장번호 없이는 발송 불가
    expect(demo.shipOrder(no, 'CJ대한통운', '123')).toBe(false);
    expect(demo.shipOrder(no, 'CJ대한통운', '1234567890')).toBe(true);
    expect(demo.shipOrder(no, '한진택배', '1234567891')).toBe(true); // 배송 중에는 송장번호만 고침
    expect(demo.order(no)).toMatchObject({ state: 'ship', tracking: '한진택배 1234567891' });
    expect(demo.adminCancel(no, '고객 요청')).toBe(false); // 발송한 뒤에는 취소 불가
    expect(demo.advanceOrder(no, 'ship')).toBe('done');
    expect(canReturn(demo.order(no)!)).toBe(true);
  });

  test('판매자가 취소해도 회원이 쓴 적립금을 한 번만 돌려줌', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    demo.setCheckout([trenchLine], 'buy');
    const o = demo.placeOrder({ ...guest(), user: 'demo', sum: calc([trenchLine], { point: 1000 }) })!;
    expect(demo.user()!.points).toBe(11400);
    demo.adminLogin('admin', 'admin1234');
    expect(demo.adminCancel(o.no, '상품 품절')).toBe(true);
    expect(demo.adminCancel(o.no, '상품 품절')).toBe(false);
    expect(cancelNote(demo.order(o.no)!)).toMatch(/^판매자 취소\(상품 품절\)/); // 손님이 이유를 알 수 있게
    expect(demo.user()!.points).toBe(12400);
  });

  test('품절 · 숨긴 상품은 주문할 수 없고, 처음으로 돌리면 원래 상품으로', () => {
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    const trench = byId('trench')!;
    for (const patch of [{ soldout: true }, { hidden: true }, { colors: trench.colors.slice(1) }]) {
      demo.saveProduct({ ...trench, ...patch });
      demo.setCheckout([trenchLine], 'buy');
      expect(demo.placeOrder(guest())).toBeNull();
    }
    demo.saveProduct({ ...trench, hidden: true });
    expect(demo.products().some(p => p.id === 'trench')).toBe(false);
    expect(byId('trench')).toBeDefined(); // 지난 주문에는 남음
    demo.reset();
    expect(byId('trench')).toEqual(trench);
    expect(demo.isAdmin()).toBe(false);
  });

  test('15분 동안 쓰지 않으면 로그아웃되고, 쓰는 동안은 이어짐', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 5, 12, 0));
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    vi.setSystemTime(new Date(2027, 0, 5, 12, 14));
    demo.adminTouch();
    vi.setSystemTime(new Date(2027, 0, 5, 12, 28));
    expect(demo.isAdmin()).toBe(true);
    vi.setSystemTime(new Date(2027, 0, 5, 12, 29));
    demo.adminTouch(); // 지난 뒤에는 되살리지 않음
    expect(demo.isAdmin()).toBe(false);
    expect(demo.adminExpired()).toBe(true);
    expect(demo.allOrders()).toEqual([]);
    expect(demo.saveAnswer('q3', '답변')).toBe(false);
    vi.useRealTimers();
  });

  test('다섯 번 잇달아 틀리면 1분 동안 맞는 비밀번호도 막음', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 5, 12, 0));
    demo.reset();
    for (let i = 0; i < 5; i++) demo.adminLogin('admin', 'wrong');
    expect(demo.adminLocked()).toBe(true);
    expect(demo.adminLogin('admin', 'admin1234')).toBe(false);
    vi.setSystemTime(new Date(2027, 0, 5, 12, 1));
    expect(demo.adminLogin('admin', 'wrong')).toBe(false);
    expect(demo.adminLocked()).toBe(false); // 막힌 시간이 지나면 다시 셈
    expect(demo.adminLogin('admin', 'admin1234')).toBe(true);
    vi.useRealTimers();
  });

  test('작업은 기록에 남고, 기록에 이름 · 연락처는 없으며, 로그인해야 볼 수 있음', () => {
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    const o = demo.allOrders().find(x => x.state === 'pay')!;
    demo.advanceOrder(o.no, 'pay');
    expect(demo.adminReveal(o.no)).toBe(true);
    demo.saveProduct({ ...byId('trench')!, price: 300000 });
    const log = demo.adminLog().map(l => l.t);
    expect(log).toEqual([expect.stringContaining('329,000원 → 300,000원'), `개인정보 보기 · 주문 ${o.no}`, `주문 ${o.no} · 입금 대기 → 배송 준비`, '로그인']);
    expect(log.join()).not.toMatch(new RegExp(`${o.buyer.name}|${o.buyer.phone}`));
    demo.adminLogout();
    expect(demo.adminLog()).toEqual([]);
    expect(demo.adminReveal(o.no)).toBe(false);
    demo.reset();
  });

  test('새 상품은 목록에 나오고 가격 계산에 쓰임', () => {
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    demo.saveProduct({ ...byId('trench')!, id: 'pnew', price: 20000, sale: 15000 });
    expect(demo.products()).toHaveLength(17);
    expect(calc([{ id: 'pnew', qty: 1 }])).toMatchObject({ pay: 15000, ship: 3000, total: 18000 });
    demo.reset();
    expect(byId('pnew')).toBeUndefined();
  });
});

describe('접근 권한', () => {
  test('비회원 주문은 주문 비밀번호가 맞아야 취소됨', () => {
    demo.reset();
    const items = [{ id: 'poplin', color: '차콜', size: 'M', qty: 1 }];
    const a = { name: '비회원', phone: '010-0000-0000' };
    demo.setCheckout(items, 'buy');
    const o = demo.placeOrder({ user: null, guestPw: hash('1234'), items, sum: calc(items), pay: 'card', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } })!;
    expect(demo.cancelOrder(o.no)).toBe(false);
    expect(demo.cancelOrder(o.no, hash('9999'))).toBe(false);
    expect(demo.cancelOrder(o.no, hash('1234'))).toBe(true);
    expect(demo.order(o.no)!.state).toBe('cancel');
  });

  test('비회원 주문도 배송 완료되면 비밀번호로 반품을 신청할 수 있음', () => {
    demo.reset();
    const items = [{ id: 'poplin', color: '차콜', size: 'M', qty: 1 }];
    const a = { name: '비회원', phone: '010-0000-0000' };
    demo.setCheckout(items, 'buy');
    const { no } = demo.placeOrder({ user: null, guestPw: hash('1234'), items, sum: calc(items), pay: 'card', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } })!;
    demo.adminLogin('admin', 'admin1234');
    demo.shipOrder(no, 'CJ대한통운', '1234567890');
    expect(demo.cancelOrder(no, hash('1234'))).toBe(false);
    demo.advanceOrder(no, 'ship');
    expect(demo.cancelOrder(no, hash('9999'))).toBe(false);
    expect(demo.cancelOrder(no, hash('1234'))).toBe(true);
    expect(demo.order(no)!.state).toBe('return');
    expect(demo.finishReturn(no)).toBe(true);
    expect(demo.finishReturn(no)).toBe(false);
    expect(stateOf(demo.order(no)!)).toBe('반품 완료');
    demo.adminLogout();
    expect(demo.shipOrder(demo.state.orders.find(x => x.state === 'ready')!.no, 'CJ대한통운', '1234567890')).toBe(false);
  });

  test('남의 주문번호로는 조회 · 취소할 수 없음', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    const no = demo.myOrders().find(o => o.state === 'ready')!.no;
    expect(demo.myOrder(no)!.no).toBe(no);

    demo.logout();
    expect(demo.myOrder(no)).toBeNull();
    expect(demo.cancelOrder(no)).toBe(false);

    demo.join({ id: 'other1', pw: 'abcd1234!', name: '다른회원', phone: '010-0000-0000', mail: 'a@b.example' });
    expect(demo.myOrder(no)).toBeNull();
    expect(demo.cancelOrder(no)).toBe(false);
    expect(demo.order(no)!.state).toBe('ready');
  });

  test('로그인 뒤 이동 주소는 사이트 안의 경로만', () => {
    expect(safeNext('/order/20261230-0000123')).toBe('/order/20261230-0000123');
    expect(safeNext('/mypage#wish')).toBe('/mypage#wish');
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', null]) expect(safeNext(bad)).toBeNull();
  });
});

describe('저장 · 기한 · 회원 정보', () => {
  const jacket = { id: 'jacket', color: '샌드', size: 'M', qty: 1 };
  const join = (birth = '') => {
    demo.reset();
    demo.join({ id: 'newbie', pw: 'abcd1234!', name: '새회원', phone: '010-0000-0000', mail: 'a@b.example', birth });
  };

  test('저장 공간이 가득 차면 알리고, 다시 저장되면 알림을 끔', () => {
    demo.reset();
    const ok = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('full'); };
    demo.cartAdd([jacket]);
    expect(demo.unsaved()).toBe(true);
    localStorage.setItem = ok;
    demo.cartAdd([jacket]);
    expect(demo.unsaved()).toBe(false);
  });

  test('입금 기한(3일)이 지난 주문만 취소됨', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 10, 12));
    demo.reset(); // 예시 입금 대기 주문은 1월 9일, 기한은 12일
    const no = demo.state.orders.find(o => o.state === 'pay')!.no;
    vi.setSystemTime(new Date(2027, 0, 12, 23));
    demo.catchUp();
    expect(demo.order(no)!.state).toBe('pay');
    vi.setSystemTime(new Date(2027, 0, 13, 1));
    demo.catchUp();
    expect(demo.order(no)!.state).toBe('cancel');
    vi.useRealTimers();
  });

  test('생일 달에 로그인하면 생일 쿠폰을 한 해에 한 번', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 3, 30, 12));
    join('2000-05-20');
    const bday = () => demo.user()!.coupons.filter(c => c.id.startsWith('bday')).map(c => c.until);
    expect(bday()).toEqual([]);
    vi.setSystemTime(new Date(2027, 4, 1, 12));
    demo.login('newbie', 'abcd1234!');
    demo.login('newbie', 'abcd1234!');
    demo.catchUp();
    expect(bday()).toEqual(['2027-05-31']);
    vi.useRealTimers();
  });

  test('장바구니 옵션 변경: 자리를 지키고, 같은 옵션은 합치고, 품절 사이즈는 안 됨', () => {
    demo.reset();
    expect(demo.cartCount()).toBe(0); // 처음에는 비어 있음
    demo.cartAdd([jacket]);
    demo.cartAdd([{ ...jacket, size: 'L', qty: 5 }]);
    const line = () => demo.cart().filter(c => c.id === 'jacket').map(c => `${c.color}/${c.size}/${c.qty}`);
    expect(demo.cartOption('jacket|샌드|M', '샌드', 'XL')).toBe(false);
    expect(demo.cartOption('jacket|샌드|M', '차콜', 'S')).toBe(true);
    expect(line()).toEqual(['샌드/L/5', '차콜/S/1']);
    demo.cartOption('jacket|차콜|S', '샌드', 'L');
    expect(line()).toEqual(['샌드/L/6']);
  });

  test('비밀번호 변경 · 탈퇴는 지금 비밀번호가 맞아야 하고, 탈퇴하면 주문도 지워짐', () => {
    join();
    expect(demo.changePassword('wrong', 'next1234!')).not.toBe('');
    expect(demo.changePassword('abcd1234!', 'next1234!')).toBe('');
    demo.setCheckout([jacket], 'buy');
    const a = { name: '새회원', phone: '010-0000-0000' };
    const o = demo.placeOrder({ user: 'newbie', items: [jacket], sum: calc([jacket]), pay: 'card', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } })!;
    expect(demo.leave('abcd1234!')).not.toBe('');
    expect(demo.leave('next1234!')).toContain('진행 중인 주문');
    demo.cancelOrder(o.no);
    expect(demo.leave('next1234!')).toBe('');
    expect(demo.user()).toBeNull();
    expect(demo.order(o.no)).toBeNull();
    expect(demo.login('newbie', 'next1234!')).toBeNull();
  });

  test('데모 계정의 비밀번호는 어느 길로도 바뀌지 않음', () => {
    demo.reset();
    demo.login('demo', 'demo1234');
    expect(demo.changePassword('demo1234', 'next1234!')).toContain('데모 계정');
    demo.setPassword('demo', 'next1234!');
    expect(demo.login('demo', 'demo1234')).not.toBeNull();
  });

  test('한 옵션이 9개를 넘으면 9개로 맞추고 알림', () => {
    demo.reset();
    expect(demo.cartAdd([{ ...jacket, qty: 9 }])).toBe(false);
    expect(demo.cartAdd([jacket])).toBe(true);
    expect(demo.cart().find(c => c.id === 'jacket')!.qty).toBe(9);
    demo.cartAdd([{ ...jacket, size: 'L' }]);
    expect(demo.cartOption('jacket|샌드|L', '샌드', 'M')).toBe('over');
  });

  test('입금 전 취소는 환불이 아니고, 결제한 주문의 취소와 구분됨', () => {
    demo.reset();
    demo.adminLogin('admin', 'admin1234');
    const [pay, ready] = (['pay', 'ready'] as const).map(s => demo.state.orders.find(o => o.state === s)!.no);
    demo.adminCancel(pay, '고객 요청');
    demo.adminCancel(ready, '고객 요청');
    expect(demo.order(pay)!.unpaid).toBe('early');
    expect(demo.order(ready)!.unpaid).toBeUndefined();
  });

  test('나중에 넣은 생년월일이 이번 달이면 바로 생일 쿠폰을 한 번 줌', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 4, 3, 12));
    join();
    demo.updateUser({ birth: '2000-05-20' });
    demo.updateUser({ birth: '2000-05-21' });
    expect(demo.user()!.coupons.filter(c => c.id.startsWith('bday'))).toHaveLength(1);
    vi.useRealTimers();
  });

  test('쇼핑 정보 수신: 가입 때 동의한 날을 저장하고 거부하면 지워짐', () => {
    const base = { pw: 'abcd1234!', name: '새회원', phone: '010-0000-0000', mail: 'a@b.cc' };
    expect(demo.join({ ...base, id: 'mkt0' }).mkt).toBe('');
    demo.join({ ...base, id: 'mkt1', mkt: '2026-12-31' });
    expect(demo.user()!.mkt).toBe('2026-12-31');
    demo.updateUser({ mkt: '' });
    expect(demo.user()!.mkt).toBe('');
    demo.reset();
  });

  test('예시 주문은 날짜가 모두 달라 주문번호가 겹치지 않음', () => {
    demo.reset();
    const dates = demo.state.orders.map(o => o.date);
    expect(new Set(dates).size).toBe(dates.length);
  });

  test('여러 상품을 산 주문: 상품마다 후기를 쓰고, 적립은 한 번, 숨긴 상품은 뺌', () => {
    join();
    const items = [jacket, { ...jacket, id: 'trench', color: '베이지' }];
    demo.setCheckout(items, 'buy');
    const a = { name: '새회원', phone: '010-0000-0000' };
    const { no } = demo.placeOrder({ user: 'newbie', items, sum: calc(items), pay: 'card', buyer: { ...a, mail: '' }, ship: { ...a, zip: '', a1: '', a2: '', memo: '' } })!;
    demo.adminLogin('admin', 'admin1234');
    demo.shipOrder(no, 'CJ대한통운', '1234567890');
    demo.advanceOrder(no, 'ship');
    const left = () => demo.toReview(demo.order(no)!).map(i => i.id);
    const write = (pid: string) => demo.addPost({ board: 'review', pid, title: '후기', body: '후기 내용입니다', cate: '', rating: 5, opt: '', orderNo: no, photos: [], secret: false, pw: '' });
    expect(left()).toEqual(['jacket', 'trench']);
    write('jacket');
    expect(left()).toEqual(['trench']);
    demo.saveProduct({ ...byId('trench')!, hidden: true });
    expect(left()).toEqual([]);
    demo.saveProduct({ ...byId('trench')!, hidden: false });
    write('trench');
    expect(left()).toEqual([]);
    expect(demo.user()!.points).toBe(500);
    demo.reset();
  });
});
