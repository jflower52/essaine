// 마이페이지: 등급 · 주문 내역(기간 · 취소 · 반품 · 구매 확정 · 후기 쓰기) · 쿠폰 · 적립금 · 관심상품 · 배송지 · 회원 정보
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { Order, User } from '../data/types';
import { byId, canConfirm, canReturn, isCouponLive, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import ProductCard from '../components/ProductCard';
import ProductLink from '../components/ProductLink';
import Field from '../components/Field';
import { digits, dot, formatPhone, img, maskPhone, monthsAgo, RE, toDate, won } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';
import { cancelNote, STATE_LABEL, stateOf } from '../lib/labels';
import MyAccount from './MyAccount';

const NAV: [href: string, label: string][] = [['#orders', '주문 내역'], ['#benefit', '쿠폰 · 적립금'], ['#wish', '관심상품'], ['#addr', '배송지 관리'], ['#account', '회원 정보']];
const PERIODS: [months: number, label: string][] = [[1, '1개월'], [3, '3개월'], [6, '6개월'], [12, '1년']];

export default function MyPage() {
  useTitle('마이페이지');
  const demo = useDemo();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const u = demo.user();
  const [wasIn] = useState(!!u);
  const cur = NAV.some(([h]) => h === hash) ? hash : '#orders';
  // 보던 중에 로그아웃했으면 메인으로, 로그인 없이 들어왔으면 로그인하고 돌아오게
  if (!u) return <Navigate to={wasIn ? to.home : to.login({ next: to.mypage(hash) })} replace />;
  return (
    <main id="main" className="container my">
      <aside className="my__side" aria-label="마이페이지 메뉴">
        <p className="my__side-title">My page</p>
        <ul>
          {NAV.map(([h, t]) => <li key={h}><a href={h} aria-current={h === cur ? 'true' : undefined}>{t}</a></li>)}
          <li><Link to={to.board('qna')}>1:1 문의</Link></li>
        </ul>
        <button className="btn btn--line btn--sm my__logout" type="button" onClick={() => { demo.logout(); navigate(to.home); }}>로그아웃</button>
      </aside>

      <div className="my__body">
        <Hello u={u} />
        <Orders />
        <Benefit u={u} />
        <Wish />
        <AddressBox u={u} />
        <MyAccount u={u} />
        <p className="rv-note">이 화면의 회원 정보는 이 브라우저에만 저장되는 데모 데이터입니다.</p>
      </div>
    </main>
  );
}

// =============== 인사 · 등급 · 요약 ===============
function Hello({ u }: { u: User }) {
  const demo = useDemo();
  const g = demo.grade(u);
  const pct = g.next ? Math.min(99, Math.floor((g.spent / g.next[1]) * 100)) : 100;
  const reviewable = demo.myOrders().flatMap(demo.toReview).length;
  const stats: [label: string, href: string, n: string | number, unit: string][] = [
    ['적립금', '#benefit', u.points.toLocaleString('ko-KR'), '원'],
    ['쿠폰', '#benefit', u.coupons.filter(isCouponLive).length, '장'],
    ['관심상품', '#wish', demo.wish().length, '개'],
    ['쓸 수 있는 후기', '#orders', reviewable, '건'],
  ];
  return (
    <section className="hello" aria-labelledby="hello-title">
      <div className="hello__who">
        <span className="hello__grade">{g.name}</span>
        <h1 className="t-h2 t-ko-head" id="hello-title"><span>{u.name}</span>님, 안녕하세요</h1>
        <p className="t-sm t-muted">
          {g.next
            ? <>다음 등급 {g.next[0]}까지 구매 금액 <b>{won(g.next[1] - g.spent)}</b> 남았습니다.{g.next[0] === 'GOLD' ? ' GOLD는 구매 금액의 3%를 적립해 드립니다.' : ''}</>
            : '가장 높은 등급입니다. 구매 금액의 3%를 적립해 드립니다.'}
        </p>
        {g.next && <span className="meter hello__meter" role="img" aria-label={`${g.next[0]} 등급까지 ${pct}% 달성`}><span style={{ width: `${pct}%` }} /></span>}
      </div>
      <dl className="hello__stats">
        {stats.map(([label, href, n, unit]) => <div key={label}><dt>{label}</dt><dd><a href={href}>{n}<small>{unit}</small></a></dd></div>)}
      </dl>
    </section>
  );
}

// =============== 주문 내역 ===============
function Orders() {
  const demo = useDemo();
  const [months, setMonths] = useState(3);
  const [msg, setMsg] = useState('');
  const from = monthsAgo(months);
  const shown = demo.myOrders().filter(o => toDate(o.date) >= from);
  const counts = { pay: 0, ready: 0, ship: 0, done: 0 };
  shown.forEach(o => { if (o.state in counts) counts[o.state as keyof typeof counts]++; });

  const confirm = (o: Order) => {
    if (canReturn(o) && !window.confirm('구매를 확정하면 반품할 수 없습니다. 확정할까요?')) return;
    if (demo.confirmOrder(o.no)) setMsg(`구매를 확정했습니다. 적립금 ${won(o.sum.earn)}을 드렸습니다.`);
  };
  const cancel = (o: Order) => {
    const back = canReturn(o);
    if (!window.confirm(back ? '반품을 신청할까요? 되돌릴 수 없습니다.' : '주문을 취소할까요? 되돌릴 수 없습니다.')) return;
    if (demo.cancelOrder(o.no)) setMsg(`${back ? '반품을 신청했습니다.' : '주문을 취소했습니다.'} 사용한 적립금과 쿠폰은 ${o.state === 'pay' ? '돌려 드렸습니다.' : `돌려 드렸고, 데모라 실제 ${back ? '회수와 환불' : '환불'}은 없습니다.`}`);
  };
  const action = (o: Order) => {
    if (o.state === 'ship') return <span className="t-sm t-muted">{o.tracking ?? '택배사 전달 완료'}</span>;
    if (o.state === 'pay' || o.state === 'ready') {
      return <button className="btn btn--line btn--sm" type="button" onClick={() => cancel(o)}>주문 취소</button>;
    }
    if (o.state === 'cancel') return <span className="t-sm t-muted">{cancelNote(o)}</span>;
    if (o.state === 'return') return <span className="t-sm t-muted">{o.returned ? '환불 완료' : '회수 접수'}</span>;
    const left = demo.toReview(o);
    return (
      <>
        {left[0] && (
          <Link className="btn btn--line btn--sm" aria-label={`${byId(left[0].id)!.name} 후기 쓰기${left.length > 1 ? `, 남은 후기 ${left.length}개` : ''}`} to={to.write('review', { pid: left[0].id, order: o.no })}>
            후기 쓰기{left.length > 1 && ` (${left.length})`}
          </Link>
        )}
        {o.reviewed && !left.length && <span className="t-sm t-muted">후기 작성 완료</span>}
        {canConfirm(o) && <button className="btn btn--text" type="button" onClick={() => confirm(o)}>구매 확정</button>}
        {canReturn(o) && <button className="btn btn--text" type="button" onClick={() => cancel(o)}>반품 신청</button>}
      </>
    );
  };

  return (
    <section className="my-sec" id="orders" aria-labelledby="orders-title">
      <div className="my-sec__head">
        <h2 className="my-sec__title" id="orders-title">주문 내역</h2>
        <div className="period" role="group" aria-label="조회 기간">
          {PERIODS.map(([m, t]) => <button key={m} type="button" aria-pressed={months === m} onClick={() => { setMonths(m); setMsg(''); }}>{t}</button>)}
        </div>
      </div>
      <ol className="flow" aria-label={`최근 ${months === 12 ? '1년' : months + '개월'} 주문 상태`}>
        {(Object.keys(counts) as (keyof typeof counts)[]).map(k => (
          <li key={k} className={counts[k] ? 'is-on' : ''}><b>{counts[k]}</b><span>{STATE_LABEL[k]}</span></li>
        ))}
      </ol>
      <ul className="orders">
        {shown.map(o => {
          const first = o.items[0];
          const p = byId(first.id)!;
          return (
            <li key={o.no} className="order" data-state={o.state}>
              <div className="order__head"><time dateTime={o.date}>{dot(o.date)}</time><span className="t-muted">주문번호 {o.no}</span><Link className="order__more t-link" to={to.orderDone(o.no)}>상세 보기</Link></div>
              <div className="order__body">
                <ProductLink p={p} className="order__img"><img src={img(p.img, 200, 266)} alt={p.alt} width={100} height={133} loading="lazy" /></ProductLink>
                <div className="order__info">
                  <ProductLink p={p} className="order__name">{p.name}{o.items.length > 1 ? ` 외 ${o.items.length - 1}건` : ''}</ProductLink>
                  <p className="t-sm t-muted">{first.color} / {first.size} · {first.qty}개</p>
                  <b>{won(o.sum.total)}</b>
                </div>
                <span className={`order__state is-${o.state}`}>{stateOf(o)}</span>
                <div className="order__act">{action(o)}</div>
              </div>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="orders__empty">이 기간에 주문한 내역이 없습니다.</p>}
      <p className="my__msg" role="status">{msg}</p>
    </section>
  );
}

// =============== 쿠폰 · 적립금 ===============
function Benefit({ u }: { u: User }) {
  return (
    <section className="my-sec" id="benefit" aria-labelledby="benefit-title">
      <div className="my-sec__head"><h2 className="my-sec__title" id="benefit-title">쿠폰 · 적립금</h2></div>
      <div className="benefit">
        <ul className="coupons">
          {u.coupons.length ? u.coupons.map(c => (
            <li key={c.id} className={`coupon${isCouponLive(c) ? '' : ' is-expired'}`}>
              <b>{c.rate ? `${c.rate}%` : <>{c.won!.toLocaleString('ko-KR')}<small>원</small></>}</b>
              <div><p>{c.name}</p><span>{c.rate ? `최대 ${won(c.max!)} 할인` : `${won(c.min)} 이상 구매 시`} · {dot(c.until)}{isCouponLive(c) ? '까지' : ' 기간 만료'}</span></div>
            </li>
          )) : <li className="coupon coupon--none"><div><p>쓸 수 있는 쿠폰이 없습니다.</p></div></li>}
        </ul>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="적립금 내역">
          <table className="point-table">
            <caption className="sr-only">적립금 내역</caption>
            <thead><tr><th scope="col">날짜</th><th scope="col">내용</th><th scope="col">적립금</th></tr></thead>
            <tbody>
              {u.pointLog.length ? u.pointLog.map((l, i) => (
                <tr key={i}><td>{dot(l.d)}</td><td>{l.t}</td><td className={l.v > 0 ? 'is-plus' : 'is-minus'}>{l.v > 0 ? '+' : '−'}{won(Math.abs(l.v))}</td></tr>
              )) : <tr><td colSpan={3}>아직 적립금 내역이 없습니다. 배송 완료된 주문을 구매 확정하면 구매 금액의 1%(GOLD는 3%), 후기를 쓰면 500원, 사진 후기는 2,000원을 드립니다.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

// =============== 관심상품 ===============
function Wish() {
  const demo = useDemo();
  const list = demo.wish().map(id => byId(id)!);
  return (
    <section className="my-sec" id="wish" aria-labelledby="wish-title">
      <div className="my-sec__head"><h2 className="my-sec__title" id="wish-title">관심상품</h2><Link className="btn btn--text" to={to.list()}>상품 더 보기</Link></div>
      <div className="prd-grid">{list.map(p => <ProductCard key={p.id} p={p} />)}</div>
      {!list.length && <p className="orders__empty">하트를 누른 상품이 여기에 모입니다.</p>}
    </section>
  );
}

// =============== 배송지 ===============
function AddressBox({ u }: { u: User }) {
  const demo = useDemo();
  const [editing, setEditing] = useState(false);
  const a = u.addr;
  const f = useForm({ 'a-name': '', 'a-phone': '', 'a-zip': '', 'a-1': '', 'a-2': '' }, {
    'a-name': v => (RE.name.test(v) ? '' : '받는 분 이름을 입력해 주세요.'),
    'a-phone': v => (RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
    'a-zip': v => (RE.zip.test(v) ? '' : '우편번호 5자리를 입력해 주세요.'),
    'a-1': v => (v.length >= 5 ? '' : '주소를 입력해 주세요.'),
  });
  const open = () => {
    f.setValues({ 'a-name': a?.name || u.name, 'a-phone': a?.phone || u.phone, 'a-zip': a?.zip || '', 'a-1': a?.a1 || '', 'a-2': a?.a2 || '' });
    setEditing(true);
    setTimeout(() => document.getElementById('a-name')?.focus(), 0);
  };
  const close = () => {
    setEditing(false);
    setTimeout(() => document.getElementById('addr-edit')?.focus(), 0);
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { focusFirst(bad); return; }
    const t = (k: keyof typeof f.values) => f.values[k].trim();
    demo.updateUser({ addr: { name: t('a-name'), phone: t('a-phone'), zip: t('a-zip'), a1: t('a-1'), a2: t('a-2') } });
    close();
    toast('배송지를 저장했습니다. 다음 주문서에 자동으로 채워집니다.');
  };
  return (
    <section className="my-sec" id="addr" aria-labelledby="addr-title">
      <div className="my-sec__head"><h2 className="my-sec__title" id="addr-title">배송지 관리</h2></div>
      <div className="addr">
        <div>
          <p><b>기본 배송지</b></p>
          <p className="t-sm">{a ? `${a.name} · ${maskPhone(a.phone)}` : '저장한 배송지가 없습니다.'}</p>
          <p className="t-sm t-muted">{a ? `(${a.zip}) ${a.a1} ${a.a2 || ''}`.trim() : '첫 주문 때 입력한 배송지가 여기에 저장됩니다.'}</p>
        </div>
        <button className="btn btn--text" type="button" id="addr-edit" aria-expanded={editing} onClick={open}>{a ? '수정' : '추가'}</button>
      </div>
      {editing && (
        <form className="mform addr-form" noValidate onSubmit={save}>
          <div className="addr-form__grid">
            <Field label="받는 분" req autoComplete="name" {...f.bind('a-name')} />
            <Field label="휴대폰 번호" req type="tel" autoComplete="tel" placeholder="010-0000-0000" inputMode="numeric" {...f.bind('a-phone', formatPhone)} />
            <Field label="우편번호" req autoComplete="postal-code" placeholder="5자리 숫자" inputMode="numeric" maxLength={5} {...f.bind('a-zip', x => digits(x, 5))} />
            <Field label="주소" req autoComplete="address-line1" placeholder="예: 서울 성동구 왕십리로" {...f.bind('a-1')} />
            <Field label="상세 주소 (선택)" autoComplete="address-line2" {...f.bind('a-2')} />
          </div>
          <div className="addr-form__act"><button className="btn btn--line btn--sm" type="button" onClick={close}>취소</button><button className="btn btn--primary btn--sm" type="submit">저장</button></div>
        </form>
      )}
    </section>
  );
}
