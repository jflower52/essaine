// 장바구니: 선택 · 수량 · 삭제 · 합계 · 주문서로 넘기기
import { useEffect, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSizeOut, SIZES } from '../data/products';
import type { CartLine, Product } from '../data/types';
import { byId, calc, canBuy, FREE_SHIP, lineKey, pickShown, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import { ProductGrid } from '../components/ProductCard';
import ProductLink from '../components/ProductLink';
import Steps from '../components/Steps';
import QtyInput from '../components/QtyInput';
import { CloseIcon } from '../components/Icons';
import { clamp, img, priceOf, won } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

/** 옵션 변경: 담은 상품의 컬러 · 사이즈를 그 자리에서 바꿈 */
function OptionEdit({ l, p }: { l: CartLine; p: Product }) {
  const demo = useDemo();
  const key = lineKey(l);
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(p.colors.some(c => c[1] === l.color) ? l.color : p.colors[0][1]);
  const [size, setSize] = useState(l.size);
  const save = (e: FormEvent) => {
    e.preventDefault();
    setOpen(false);
    const done = demo.cartOption(key, color, size);
    if (done) toast(done === 'over' ? '같은 옵션과 합쳤습니다. 9개까지 담을 수 있어 9개로 맞췄습니다.' : '옵션을 바꿨습니다.');
    // 옵션이 바뀌면 줄이 새로 그려져서, 새 줄의 버튼으로 커서를 옮김
    setTimeout(() => document.getElementById(`opt-${lineKey({ id: l.id, color, size })}`)?.focus(), 0);
  };
  return (
    <>
      <button className="ci__change t-link" type="button" id={`opt-${key}`} aria-expanded={open} aria-label={`${p.name} 옵션 변경`} onClick={() => setOpen(o => !o)}>옵션 변경</button>
      {open && (
        <form className="ci__edit" onSubmit={save}>
          <select className="select" aria-label="컬러" value={color} onChange={e => setColor(e.target.value)}>{p.colors.map(c => <option key={c[1]}>{c[1]}</option>)}</select>
          <select className="select" aria-label="사이즈" value={size} onChange={e => setSize(e.target.value)}>{SIZES.map(([s]) => <option key={s} value={s} disabled={isSizeOut(p, s)}>{s}{isSizeOut(p, s) ? ' (품절)' : ''}</option>)}</select>
          <button className="btn btn--line btn--sm" type="submit">바꾸기</button>
        </form>
      )}
    </>
  );
}

const RECOMMEND = ['trouser', 'poplin', 'cardigan', 'blouse'];

export default function Cart() {
  useTitle('장바구니');
  const demo = useDemo();
  const navigate = useNavigate();
  const [msg, setMsg] = useState('');
  const lines = demo.cart();
  const live = lines.filter(canBuy);
  const picked = live.filter(l => l.on);
  const s = calc(picked, { rate: demo.earnRate() });
  const empty = lines.length === 0;
  const left = FREE_SHIP - s.pay;

  // 비었을 때 푸터 아래 여백 없애기 (cart.css의 .is-cart-empty)
  useEffect(() => {
    document.body.classList.toggle('is-cart-empty', empty);
    return () => document.body.classList.remove('is-cart-empty');
  }, [empty]);

  const remove = (keys: string[], text: string) => {
    demo.cartRemove(keys);
    toast(text);
  };
  const goOrder = (e: MouseEvent) => {
    e.preventDefault();
    if (!picked.length) { setMsg('주문할 상품을 선택해 주세요.'); return; }
    demo.setCheckout(picked.map(({ id, color, size, qty }) => ({ id, color, size, qty })), 'cart');
    navigate(to.order);
  };

  return (
    <>
      <main id="main" className="container cart">
        <div className="cart__head">
          <h1 className="t-h2 t-ko-head">장바구니</h1>
          <Steps cur={0} />
        </div>

        <div className="cart__grid">
          <section className="cart__list" aria-labelledby="cart-list-title">
            <h2 className="sr-only" id="cart-list-title">담은 상품</h2>
            <div className="ship-bar" hidden={empty}>
              <p>{s.pay === 0 ? '주문할 상품을 선택해 주세요.' : left > 0 ? <><b>{won(left)}</b> 더 담으면 무료배송입니다.</> : '무료배송 조건을 채웠습니다.'}</p>
              <span className="meter"><span style={{ width: `${Math.min(100, (s.pay / FREE_SHIP) * 100)}%` }} /></span>
            </div>
            <div className="cart__tools" hidden={empty}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={live.length > 0 && picked.length === live.length}
                  disabled={!live.length}
                  ref={el => { if (el) el.indeterminate = picked.length > 0 && picked.length < live.length; }}
                  onChange={e => demo.cartSetAll(e.target.checked)}
                /> 전체 선택 <span>({picked.length}/{live.length})</span>
              </label>
              <button className="btn btn--text" type="button" onClick={() => picked.length && remove(picked.map(lineKey), `선택한 상품 ${picked.length}개를 뺐습니다.`)}>선택 삭제</button>
            </div>

            <ul className="ci-list">
              {lines.map(l => {
                const p = byId(l.id)!;
                const key = lineKey(l);
                const ok = canBuy(l);
                const setQty = (q: number) => demo.cartSet(key, { qty: clamp(q || 1, 1, 9) });
                return (
                  <li key={key} className={`ci${l.on && ok ? '' : ' is-off'}`}>
                    <label className="check ci__check"><input type="checkbox" checked={l.on && ok} disabled={!ok} aria-label={`${p.name} 선택`} onChange={e => { demo.cartSet(key, { on: e.target.checked }); setMsg(''); }} /></label>
                    <ProductLink p={p} className="ci__img"><img src={img(p.img, 240, 320)} alt={p.alt} width={120} height={160} loading="lazy" /></ProductLink>
                    <div className="ci__info">
                      <ProductLink p={p} className="ci__name">{p.name}</ProductLink>
                      <p className="ci__opt">{l.color} / {l.size}{!ok && ' · 품절되어 주문할 수 없습니다'}</p>
                      {!p.soldout && !p.hidden && <OptionEdit l={l} p={p} />}
                    </div>
                    <div className="qty ci__qty">
                      <button type="button" aria-label={`${p.name} 수량 줄이기`} onClick={() => setQty(l.qty - 1)}>−</button>
                      <QtyInput value={l.qty} label={`${p.name} 수량`} onChange={setQty} />
                      <button type="button" aria-label={`${p.name} 수량 늘리기`} onClick={() => setQty(l.qty + 1)}>+</button>
                    </div>
                    <div className="ci__price">{p.sale ? <del>{won(p.price * l.qty)}</del> : null}<b>{won(priceOf(p) * l.qty)}</b></div>
                    <button className="ci__del" type="button" aria-label={`${p.name} 삭제`} onClick={() => remove([key], '장바구니에서 뺐습니다.')}><CloseIcon /></button>
                  </li>
                );
              })}
            </ul>
            <div className="cart__empty" hidden={!empty}>
              <p>장바구니가 비어 있습니다.</p>
              <Link className="btn btn--primary" to={to.list('new')}>신상품 보러 가기</Link>
            </div>
          </section>

          <aside className="sum" aria-labelledby="sum-title">
            <h2 className="sum__title" id="sum-title">결제 예정 금액</h2>
            <dl className="sum__rows">
              <dt>상품 금액</dt><dd>{won(s.list)}</dd>
              <dt>상품 할인</dt><dd className="is-minus">{s.disc ? '−' : ''}{won(s.disc)}</dd>
              <dt>배송비</dt><dd>{s.ship ? won(s.ship) : s.pay ? '무료' : '0원'}</dd>
            </dl>
            <div className="sum__total"><span>합계</span><b>{won(s.total)}</b></div>
            <p className="sum__point">{demo.user() ? <>구매 확정 시 <b>{won(s.earn)}</b> 적립 · 쿠폰은 주문서에서 적용합니다.</> : <>회원으로 주문하면 <b>{won(s.earn)}</b> 적립 · 쿠폰도 쓸 수 있습니다.</>}</p>
            <Link className="btn btn--primary btn--block" to={to.order} onClick={goOrder}>선택 상품 주문하기</Link>
            <Link className="btn btn--line btn--block" to={to.list()}>쇼핑 계속하기</Link>
            <p className={`sum__msg${msg ? ' is-err' : ''}`} role="status">{msg}</p>
          </aside>
        </div>

        <section className="sec sec--tight" aria-labelledby="cart-rec-title">
          <div className="sec-head"><div><h2 className="t-h2 t-ko-head" id="cart-rec-title">함께 담기 좋은 옷</h2></div></div>
          <ProductGrid items={pickShown(RECOMMEND)} />
        </section>
      </main>

      <div className="orderbar">
        <div><span>합계</span><b>{won(s.total)}</b></div>
        <Link className="btn btn--primary" to={to.order} onClick={goOrder}>주문하기</Link>
      </div>
    </>
  );
}
