// 주문서: 장바구니나 '바로 구매하기'에서 넘어온 상품으로 주문서를 만들고 데모 결제
import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Coupon, PayMethod } from '../data/types';
import { byId, calc, canBuy, couponAmt, isCouponLive, useDemo } from '../store/demoStore';
import Field from '../components/Field';
import OrderItems from '../components/OrderItems';
import Steps from '../components/Steps';
import { digits, formatPhone, hash, priceOf, RE, won } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const MEMOS = ['배송 메모를 고르세요', '문 앞에 놓아 주세요', '경비실에 맡겨 주세요', '배송 전에 연락 주세요', '택배함에 넣어 주세요'];
const PAYS: [PayMethod, string][] = [['card', '신용카드'], ['bank', '무통장 입금'], ['phone', '휴대폰 결제']];

export default function Order() {
  useTitle('주문서 작성');
  const demo = useDemo();
  const co = demo.checkout();
  const items = co ? co.items.filter(canBuy) : [];
  const out = co ? co.items.length - items.length : 0;
  return (
    <main id="main" className="container cart ord">
      <div className="cart__head">
        <h1 className="t-h2 t-ko-head">주문서 작성</h1>
        <Steps cur={1} />
      </div>
      {out > 0 && <p className="t-sm t-muted" role="status">그사이 품절된 상품 {out}개를 주문서에서 뺐습니다.</p>}
      {/* key: 로그인 · 로그아웃하면 앞사람의 이름 · 주소가 남지 않게 새로 그림 */}
      {items.length ? <OrderForm key={demo.state.me} items={items} /> : (
        <div className="cart__empty ord__empty">
          <p>주문할 상품이 없습니다. 장바구니에서 상품을 골라 주세요.</p>
          <Link className="btn btn--primary" to={to.cart}>장바구니로 가기</Link>
        </div>
      )}
    </main>
  );
}

function OrderForm({ items }: { items: { id: string; color: string; size: string; qty: number }[] }) {
  const demo = useDemo();
  const navigate = useNavigate();
  const u = demo.user();
  const [pay, setPay] = useState<PayMethod>('card');
  const [same, setSame] = useState(false);
  const [agree, setAgree] = useState(false);
  const [agreeErr, setAgreeErr] = useState('');
  const [summary, setSummary] = useState('');

  // ---- 금액 · 쿠폰 ----
  const base = useMemo(() => calc(items), [items]);
  const coupons: Coupon[] = u ? u.coupons.filter(isCouponLive) : [];
  const [couponId, setCouponId] = useState(() => coupons.filter(c => base.pay >= c.min).sort((a, b) => couponAmt(b, base.pay) - couponAmt(a, base.pay))[0]?.id || '');
  const [pointIn, setPointIn] = useState('');

  const f = useForm({
    'o-name': u?.name || '', 'o-phone': u?.phone || '', 'o-mail': u?.mail || '', 'o-gpw': '',
    'r-name': u?.addr?.name || '', 'r-phone': u?.addr?.phone || '', 'r-zip': u?.addr?.zip || '', 'r-1': u?.addr?.a1 || '', 'r-2': u?.addr?.a2 || '',
    'r-memo': '', 'o-depositor': '', 'o-note': '',
  }, {
    'o-name': v => (RE.name.test(v) ? '' : '주문자 이름을 2자 이상 입력해 주세요.'),
    'o-phone': v => (RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
    'o-mail': v => (RE.mail.test(v) ? '' : '이메일 주소 형식을 확인해 주세요.'),
    'o-gpw': v => (u || /^\d{4,}$/.test(v) ? '' : '숫자 4자리 이상으로 정해 주세요.'),
    'r-name': v => (RE.name.test(v) ? '' : '받는 분 이름을 입력해 주세요.'),
    'r-phone': v => (RE.phone.test(v) ? '' : '받는 분 휴대폰 번호를 정확히 입력해 주세요.'),
    'r-zip': v => (RE.zip.test(v) ? '' : '우편번호 5자리를 입력해 주세요.'),
    'r-1': v => (v.length >= 5 ? '' : '주소를 입력해 주세요.'),
    'o-depositor': v => (pay !== 'bank' || v.length >= 2 ? '' : '입금자 이름을 입력해 주세요.'),
  });
  const v = f.values;

  // 주문자와 같음: 체크하면 받는 분 칸을 주문자 정보로 채움
  const setBuyer = (k: 'o-name' | 'o-phone', val: string) => {
    f.set(k, val);
    if (same) f.set(k === 'o-name' ? 'r-name' : 'r-phone', val);
  };
  const toggleSame = (on: boolean) => {
    setSame(on);
    if (on) { f.set('r-name', v['o-name']); f.set('r-phone', v['o-phone']); }
  };

  const coupon = couponAmt(coupons.find(c => c.id === couponId), base.pay);
  const maxPoint = u ? Math.max(0, Math.min(u.points, base.pay - coupon)) : 0;
  const point = Math.min(Math.floor((+pointIn || 0) / 100) * 100, Math.floor(maxPoint / 100) * 100);
  const sum = calc(items, { coupon, point: Math.max(0, point), rate: demo.earnRate() });
  const fixPoint = () => { if (pointIn !== '' && +pointIn !== sum.point) setPointIn(String(sum.point)); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const keys = (Object.keys(v) as (keyof typeof v)[]).filter(k => (k !== 'o-gpw' || !u) && (k !== 'o-depositor' || pay === 'bank'));
    const bad = f.validate(keys);
    setAgreeErr(agree ? '' : '결제에 동의해 주세요.');
    const n = bad.length + (agree ? 0 : 1);
    setSummary(n ? `입력 내용을 확인해 주세요. ${n}곳을 고쳐야 합니다.` : '');
    if (bad.length) { focusFirst(bad); return; }
    if (!agree) { document.getElementById('o-agree')?.focus(); return; }

    const t = (k: keyof typeof v) => v[k].trim();
    const ship = { name: t('r-name'), phone: t('r-phone'), zip: t('r-zip'), a1: t('r-1'), a2: t('r-2'), memo: v['r-memo'] };
    if (u && !u.addr) demo.updateUser({ addr: { name: ship.name, phone: ship.phone, zip: ship.zip, a1: ship.a1, a2: ship.a2 } });
    const order = demo.placeOrder({
      user: u ? u.id : null,
      guestPw: u ? null : hash(t('o-gpw')),
      items: items.map(i => ({ unit: priceOf(byId(i.id)!), ...i })),
      sum, pay, depositor: t('o-depositor'),
      couponId: sum.coupon ? couponId : '',
      buyer: { name: t('o-name'), phone: t('o-phone'), mail: t('o-mail') },
      ship,
      note: t('o-note'),
    });
    if (!order) return;
    navigate(to.orderDone(order.no), { replace: true, state: { fresh: true } });
  };

  const tel = { type: 'tel', inputMode: 'numeric' as const, placeholder: '010-0000-0000' };
  return (
    <form className="mform cart__grid ord__form" noValidate onSubmit={submit}>
      <div className="ord__main">
        <section className="ord-sec" aria-labelledby="ord-items-title">
          <h2 className="ord-sec__title" id="ord-items-title">주문 상품 <span className="t-muted">{items.length}개</span></h2>
          <OrderItems items={items} />
          <Field label="요청사항 (선택)" autoComplete="off" maxLength={100} placeholder="예: 바지 기장을 2cm 줄여 주세요" hint="기장 수선은 무료입니다. 원하시는 길이를 적어 주세요." {...f.bind('o-note')} />
        </section>

        <section className="ord-sec" aria-labelledby="ord-buyer-title">
          <div className="ord-sec__head">
            <h2 className="ord-sec__title" id="ord-buyer-title">주문자</h2>
            <p className="t-sm t-muted">{u ? `${u.name}님 회원 주문` : <>비회원 주문입니다. <Link className="t-link" to={to.login({ next: to.order })}>로그인</Link>하면 쿠폰과 적립금을 쓸 수 있습니다.</>}</p>
          </div>
          <div className="ord-grid">
            <Field label="이름" req autoComplete="name" {...f.bind('o-name')} onChange={e => setBuyer('o-name', e.target.value)} />
            <Field label="휴대폰 번호" req autoComplete="tel" {...tel} {...f.bind('o-phone')} onChange={e => setBuyer('o-phone', formatPhone(e.target.value))} />
            <Field label="이메일" req type="email" autoComplete="email" placeholder="name@example.com" {...f.bind('o-mail')} />
          </div>
          {!u && (
            <div className="ord-grid">
              <Field label="비회원 주문 비밀번호" req type="password" autoComplete="off" inputMode="numeric" hint="숫자 4자리 이상. 로그인 화면의 비회원 주문 조회에 씁니다." {...f.bind('o-gpw')} />
              <p className="t-sm t-muted">이름 · 연락처 · 주소는 주문 처리와 배송에만 쓰고 이 브라우저에만 저장합니다. <Link className="t-link" to={to.post('n6')} target="_blank">개인정보처리방침(새 창)</Link></p>
            </div>
          )}
        </section>

        <section className="ord-sec" aria-labelledby="ord-ship-title">
          <div className="ord-sec__head">
            <h2 className="ord-sec__title" id="ord-ship-title">배송지</h2>
            <label className="check"><input type="checkbox" checked={same} onChange={e => toggleSame(e.target.checked)} /> 주문자와 같음</label>
          </div>
          <div className="ord-grid">
            <Field label="받는 분" req autoComplete="shipping name" {...f.bind('r-name')} />
            <Field label="휴대폰 번호" req autoComplete="shipping tel" {...tel} {...f.bind('r-phone', formatPhone)} />
            <Field label="우편번호" req autoComplete="shipping postal-code" placeholder="5자리 숫자" inputMode="numeric" maxLength={5} {...f.bind('r-zip', x => digits(x, 5))} />
            <Field label="주소" req autoComplete="shipping address-line1" placeholder="예: 서울 성동구 왕십리로" {...f.bind('r-1')} />
            <Field label="상세 주소 (선택)" autoComplete="shipping address-line2" {...f.bind('r-2')} />
            <div className="field">
              <label className="field__label" htmlFor="r-memo">배송 메모</label>
              <div className="field__row">
                <select className="select" id="r-memo" value={v['r-memo']} onChange={e => f.set('r-memo', e.target.value)}>
                  {MEMOS.map((m, i) => <option key={m} value={i ? m : ''}>{m}</option>)}
                </select>
              </div>
            </div>
          </div>
        </section>

        {u && (
          <section className="ord-sec" aria-labelledby="ord-disc-title">
            <h2 className="ord-sec__title" id="ord-disc-title">쿠폰 · 적립금</h2>
            <div className="ord-grid">
              <div className="field">
                <label className="field__label" htmlFor="o-coupon">쿠폰</label>
                <div className="field__row">
                  <select className="select" id="o-coupon" value={couponId} onChange={e => setCouponId(e.target.value)}>
                    <option value="">{coupons.length ? '쿠폰을 쓰지 않음' : '쓸 수 있는 쿠폰이 없습니다'}</option>
                    {coupons.map(c => {
                      const ok = base.pay >= c.min;
                      return (
                        <option key={c.id} value={c.id} disabled={!ok}>
                          {c.name} · {c.rate ? `${c.rate}% (최대 ${won(c.max!)})` : won(c.won!)}{ok ? ` · ${won(couponAmt(c, base.pay))} 할인` : ` · ${won(c.min)} 이상 구매 시`}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <Field
                id="o-point" label="적립금 사용" type="number" placeholder="0" inputMode="numeric" min={0} step={100}
                value={pointIn} onChange={e => setPointIn(e.target.value)} onBlur={fixPoint}
                hint={`보유 ${won(u.points)} · 100원 단위로 쓸 수 있습니다.`}
                after={<button className="btn btn--line btn--sm" type="button" onClick={() => setPointIn(String(Math.floor(maxPoint / 100) * 100))}>모두 사용</button>}
              />
            </div>
          </section>
        )}

        <section className="ord-sec" aria-labelledby="ord-pay-title">
          <h2 className="ord-sec__title" id="ord-pay-title">결제 수단</h2>
          <div className="pay-opts" role="radiogroup" aria-labelledby="ord-pay-title">
            {PAYS.map(([k, t]) => (
              <label key={k} className="pay-opt"><input type="radio" name="pay" value={k} checked={pay === k} onChange={() => setPay(k)} /><span>{t}</span></label>
            ))}
          </div>
          {pay === 'bank' && (
            <div className="ord-grid">
              <Field label="입금자 이름" req autoComplete="off" hint="주문 후 3일 안에 입금하지 않으면 자동으로 취소됩니다." {...f.bind('o-depositor')} />
            </div>
          )}
        </section>
      </div>

      <aside className="sum ord__sum" aria-labelledby="o-sum-title">
        <h2 className="sum__title" id="o-sum-title">결제 금액</h2>
        <dl className="sum__rows">
          <dt>상품 금액</dt><dd>{won(sum.list)}</dd>
          <dt>상품 할인</dt><dd className="is-minus">{sum.disc ? '−' : ''}{won(sum.disc)}</dd>
          <dt>쿠폰 할인</dt><dd className="is-minus">{sum.coupon ? '−' : ''}{won(sum.coupon)}</dd>
          <dt>적립금 사용</dt><dd className="is-minus">{sum.point ? '−' : ''}{won(sum.point)}</dd>
          <dt>배송비</dt><dd>{sum.ship ? won(sum.ship) : '무료'}</dd>
        </dl>
        <div className="sum__total"><span>결제 금액</span><b>{won(sum.total)}</b></div>
        <p className="sum__point">{u ? '구매 확정 시' : '회원으로 주문하면'} <b>{won(sum.earn)}</b> 적립</p>
        <div className={`field ord__agree${agreeErr ? ' is-error' : ''}`}>
          <label className="check"><input type="checkbox" id="o-agree" aria-describedby="o-agree-msg" checked={agree} onChange={e => { setAgree(e.target.checked); if (e.target.checked) setAgreeErr(''); }} /> 주문 내용을 확인했으며 결제에 동의합니다</label>
          <p className="field__msg" id="o-agree-msg">{agreeErr}</p>
        </div>
        <button className="btn btn--primary btn--block" type="submit">{won(sum.total)} 결제하기</button>
        <p className="field__msg mform__summary" role="alert">{summary}</p>
        <p className="sum__note">데모 결제입니다. 카드 정보를 받지 않으며 실제로 돈이 나가지 않습니다. 실제 주소나 연락처는 넣지 마세요.</p>
      </aside>
    </form>
  );
}
