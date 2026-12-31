// 주문 완료 · 주문 상세 (/order/:주문번호)
// 결제 직후에는 '주문 완료', 마이페이지나 비회원 조회로 열면 '주문 상세'
import { Fragment, useEffect, useRef } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { canReturn, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import OrderItems from '../components/OrderItems';
import Steps from '../components/Steps';
import { dot, maskPhone, toDate, won } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';
import { cancelNote, PAY_LABEL, stateOf } from '../lib/labels';

const BANK = '데모은행 000-000000-00-000 · 예금주 ESSAINE';

export default function OrderDone() {
  const demo = useDemo();
  const { no = '' } = useParams();
  const nav = useLocation().state as { fresh?: boolean; guest?: boolean } | null;
  const o = demo.order(no);
  const fresh = !!nav?.fresh && o?.state !== 'cancel' && o?.state !== 'return';
  // 회원 주문: 로그인한 본인만. 비회원 주문: 결제 직후이거나 비회원 조회에서 비밀번호를 확인한 경우만.
  const allowed = !!o && (o.user ? o.user === demo.state.me : !!nav?.fresh || !!nav?.guest);
  const title = !allowed ? '주문 상세' : fresh ? '주문 완료' : '주문 상세';
  useTitle(title);
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (fresh) box.current?.focus(); }, [fresh]);

  if (!o || !allowed) {
    return (
      <main id="main" className="container cart ord">
        <div className="cart__head"><h1 className="t-h2 t-ko-head">{title}</h1><Steps cur={2} /></div>
        <div className="cart__empty ord__empty">
          {/* 없는 번호와 남의 주문을 같은 문구로: 번호를 바꿔 가며 주문이 있는지 알아낼 수 없게 */}
          <p>주문을 찾을 수 없거나 볼 수 있는 권한이 없습니다. 회원 주문은 로그인한 본인만, 비회원 주문은 주문 조회에서 비밀번호를 확인한 뒤 볼 수 있습니다.</p>
          <Link className="btn btn--primary" to={demo.state.me ? to.mypage('#orders') : to.login({ next: to.orderDone(no) })}>{demo.state.me ? '내 주문 내역' : '로그인'}</Link>
          <Link className="btn btn--line" to={to.login({ tab: 'guest' })}>비회원 주문 조회</Link>
        </div>
      </main>
    );
  }

  const back = canReturn(o);
  const cancel = () => {
    if (!window.confirm(back ? '반품을 신청할까요? 되돌릴 수 없습니다.' : '주문을 취소할까요? 되돌릴 수 없습니다.')) return;
    if (!demo.cancelOrder(o.no, o.guestPw)) return;
    toast(back ? '반품을 신청했습니다. 데모라 실제 회수와 환불은 없습니다.' : `주문을 취소했습니다.${o.state === 'pay' ? '' : ' 데모라 실제 환불은 없습니다.'}`);
    box.current?.focus();
  };
  const due = toDate(o.date);
  due.setDate(due.getDate() + 3);
  const rows: [string, string][] = [
    ['주문번호', o.no], ['주문일', dot(o.date)], ['주문 상태', stateOf(o)], ['결제 수단', PAY_LABEL[o.pay] || o.pay],
    ...(o.unpaid || o.sellerCancel ? [['취소 사유', cancelNote(o)]] as [string, string][] : []),
    ...(o.tracking ? [['송장번호', o.tracking]] as [string, string][] : []),
    ...(o.state === 'pay' ? [['입금 계좌', BANK], ['입금자', o.depositor || o.buyer.name]] as [string, string][] : []),
    ['받는 분', `${o.ship.name} · ${maskPhone(o.ship.phone)}`],
    ['주소', `(${o.ship.zip}) ${o.ship.a1} ${o.ship.a2 || ''}`.trim()],
    ...(o.ship.memo ? [['배송 메모', o.ship.memo]] as [string, string][] : []),
    ...(o.note ? [['요청사항', o.note]] as [string, string][] : []),
    ['상품 금액', won(o.sum.list)],
    ...(o.sum.disc ? [['상품 할인', '−' + won(o.sum.disc)]] as [string, string][] : []),
    ...(o.sum.coupon ? [['쿠폰 할인', '−' + won(o.sum.coupon)]] as [string, string][] : []),
    ...(o.sum.point ? [['적립금 사용', '−' + won(o.sum.point)]] as [string, string][] : []),
    ['배송비', o.sum.ship ? won(o.sum.ship) : '무료'],
  ];

  return (
    <main id="main" className="container cart ord">
      <div className="cart__head"><h1 className="t-h2 t-ko-head">{title}</h1><Steps cur={2} /></div>
      <section className="ord-done" ref={box} tabIndex={-1} aria-labelledby="done-title">
        <h2 className="t-h2 t-ko-head" id="done-title">{fresh ? '주문이 완료되었습니다' : `주문번호 ${o.no}`}</h2>
        <p className="ord-done__lead">
          {o.state === 'pay'
            ? `${dot(due)}까지 아래 계좌로 ${won(o.sum.total)}을 입금해 주세요.`
            : fresh ? `${o.buyer.name}님, 주문해 주셔서 감사합니다. 평일 오후 2시 전 결제는 당일 출고됩니다.` : `주문 상태: ${stateOf(o)}`}
        </p>
        <dl className="ord-done__info">
          {rows.map(([k, val]) => <Fragment key={k}><dt>{k}</dt><dd>{val}</dd></Fragment>)}
          <dt>결제 금액</dt><dd className="is-total">{won(o.sum.total)}</dd>
        </dl>
        <OrderItems items={o.items} />
        <div className="ord-done__cta">
          {o.user ? (
            <><Link className="btn btn--primary" to={to.mypage('#orders')}>주문 내역 보기</Link><Link className="btn btn--line" to={to.list()}>쇼핑 계속하기</Link></>
          ) : (
            <><Link className="btn btn--primary" to={to.list()}>쇼핑 계속하기</Link><Link className="btn btn--line" to={to.login({ tab: 'guest' })}>비회원 주문 조회</Link>
              {(back || ['pay', 'ready'].includes(o.state)) && <button className="btn btn--line" type="button" onClick={cancel}>{back ? '반품 신청' : '주문 취소'}</button>}</>
          )}
        </div>
      </section>
    </main>
  );
}
