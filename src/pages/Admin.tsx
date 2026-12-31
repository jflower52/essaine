// 관리자 화면 (/admin): 로그인 · 주문 처리 · 상품 관리 · 문의 답변 · 작업 기록
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { readablePosts } from '../data/boardPosts';
import type { Order, OrderState } from '../data/types';
import { ADMIN_IDLE_MIN, ADMIN_TRIES, byId, isTrackingNo, NEXT_STATE, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import Field from '../components/Field';
import { LockIcon } from '../components/Icons';
import OrderItems from '../components/OrderItems';
import { digits, dot, maskAddr, maskMail, maskPhone, won, ymd } from '../lib/format';
import { cancelNote, PAY_LABEL, STATE_LABEL, stateOf } from '../lib/labels';
import { to } from '../lib/routes';
import { focusFirst, useForm } from '../lib/useForm';
import { useTitle } from '../lib/useTitle';
import AdminProducts from './AdminProducts';

const TABS = { orders: '주문 관리', products: '상품 관리', qna: '문의 답변', log: '작업 기록' } as const;
type Tab = keyof typeof TABS;
const NEXT_LABEL: Partial<Record<OrderState, string>> = { pay: '입금 확인', ship: '배송 완료 처리' };

export default function Admin() {
  const demo = useDemo();
  const { tab = 'orders' } = useParams();
  const known = Object.hasOwn(TABS, tab);
  // 쓰는 동안은 로그인을 이어 가고, 오래 쓰지 않으면 화면을 로그인으로 바꿈
  const [, setOn] = useState(true);
  useEffect(() => {
    const check = () => setOn(demo.isAdmin());
    const used = () => { demo.adminTouch(); check(); };
    const t = setInterval(check, 10_000);
    document.addEventListener('pointerdown', used);
    document.addEventListener('keydown', used);
    return () => { clearInterval(t); document.removeEventListener('pointerdown', used); document.removeEventListener('keydown', used); };
  }, [demo]);
  useTitle(known ? `${TABS[tab as Tab]} · 관리자` : '관리자');
  if (!known) return <Navigate to={to.admin()} replace />;
  const isAdmin = demo.isAdmin();
  return (
    <>
      <header className="adm-hd">
        <div className="container adm-hd__in">
          <Link className="logo" to={to.admin()}>ESSAINE</Link>
          <span className="adm-hd__tag">관리자</span>
          <Link className="btn btn--text adm-hd__shop" to={to.home}>쇼핑몰 보기</Link>
          {isAdmin && <button className="btn btn--text" type="button" onClick={demo.adminLogout}>로그아웃</button>}
        </div>
      </header>
      {isAdmin ? (
        <main id="main" className="container my adm">
          <nav className="my__side" aria-label="관리자 메뉴">
            <ul>
              {(Object.keys(TABS) as Tab[]).map(k => (
                <li key={k}><Link to={to.admin(k === 'orders' ? undefined : k)} aria-current={k === tab ? 'page' : undefined}>{TABS[k]}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="my__body">
            <h1 className="t-h2 t-ko-head">{TABS[tab as Tab]}</h1>
            {tab === 'orders' ? <Orders /> : tab === 'products' ? <AdminProducts /> : tab === 'qna' ? <Questions /> : <Log />}
          </div>
        </main>
      ) : <AdminLogin />}
    </>
  );
}

// =============== 로그인 ===============
function AdminLogin() {
  const demo = useDemo();
  const [err, setErr] = useState('');
  const f = useForm({ 'a-id': '', 'a-pw': '' }, {
    'a-id': v => (v ? '' : '아이디를 입력해 주세요.'),
    'a-pw': v => (v ? '' : '비밀번호를 입력해 주세요.'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { focusFirst(bad); return; }
    if (!demo.adminLogin(f.values['a-id'].trim(), f.values['a-pw'])) setErr(demo.adminLocked() ? `${ADMIN_TRIES}번 잇달아 틀려 1분 동안 로그인할 수 없습니다. 잠시 뒤 다시 해 주세요.` : '아이디 또는 비밀번호가 맞지 않습니다.');
  };
  return (
    <main id="main" className="member__body adm-login">
      <h1 className="t-h2 t-ko-head">관리자 로그인</h1>
      {demo.adminExpired() && <p className="t-sm" role="alert">{ADMIN_IDLE_MIN}분 동안 쓰지 않아 자동으로 로그아웃했습니다. 다시 로그인해 주세요.</p>}
      <div className="demo-acc">
        <p><b>데모 관리자 계정</b><span>아이디 admin · 비밀번호 admin1234</span></p>
        <button className="btn btn--line btn--sm" type="button" onClick={() => { f.setValues({ 'a-id': 'admin', 'a-pw': 'admin1234' }); document.getElementById('a-pw')?.focus(); }}>계정 넣기</button>
      </div>
      <form className="mform" noValidate onSubmit={submit}>
        <Field label="아이디" req autoComplete="off" {...f.bind('a-id')} />
        <Field label="비밀번호" req type="password" autoComplete="off" reveal {...f.bind('a-pw')} />
        <button className="btn btn--primary btn--block" type="submit">로그인</button>
        <p className={`mform__done${err ? ' is-err' : ''}`} role="status">{err}</p>
      </form>
      <p className="rv-note">주문, 상품, 답변은 이 브라우저에만 저장됩니다. 여기서 바꾼 내용은 다른 방문자에게 보이지 않습니다.</p>
    </main>
  );
}

// =============== 주문 관리 ===============
const FILTERS: ['all' | OrderState, string][] = [['all', '전체'], ...(Object.entries({ ...STATE_LABEL, return: '반품' }) as [OrderState, string][])];

function Orders() {
  const demo = useDemo();
  const [filter, setFilter] = useState<'all' | OrderState>('all');
  const [form, setForm] = useState<{ no: string; kind: 'ship' | 'cancel' } | null>(null);
  const all = demo.allOrders();
  const count = (s: 'all' | OrderState) => (s === 'all' ? all.length : all.filter(o => o.state === s).length);
  const shown = all.filter(o => filter === 'all' || o.state === filter);
  const month = ymd(new Date()).slice(0, 7);
  const sales = all.filter(o => o.date.startsWith(month) && !['pay', 'cancel', 'return'].includes(o.state)).reduce((s, o) => s + o.sum.total, 0);

  const advance = (o: Order) => {
    if (!window.confirm(`${o.buyer.name}님 주문을 ${NEXT_LABEL[o.state]}할까요? 되돌릴 수 없습니다.`)) return;
    const next = demo.advanceOrder(o.no, o.state);
    if (next) toast(`${o.buyer.name}님 주문을 ‘${STATE_LABEL[next]}’ 상태로 바꿨습니다.`);
  };
  const finish = (o: Order) => {
    if (!window.confirm(`${o.buyer.name}님이 보낸 상품을 받았나요? 반품을 완료하면 되돌릴 수 없습니다.`)) return;
    if (demo.finishReturn(o.no)) toast('반품을 완료했습니다. 데모라 실제 환불은 없습니다.');
  };

  return (
    <section className="my-sec" aria-label="주문 목록">
      <p className="adm-sum">이번 달 매출 <b>{won(sales)}</b> <span className="t-sm t-muted">입금 대기 · 취소 · 반품 제외</span></p>
      <div className="bd-cates" role="group" aria-label="주문 상태">
        {FILTERS.map(([k, t]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{t} {count(k)}</button>)}
      </div>
      <ul className="orders">
        {shown.map(o => {
          const first = byId(o.items[0].id);
          return (
            <li key={o.no} className="order">
              <div className="order__head"><time dateTime={o.date}>{dot(o.date)}</time><span className="t-muted">주문번호 {o.no}</span></div>
              <div className="adm-order">
                <div className="order__info">
                  <b>{o.buyer.name} <span className="t-sm t-muted">{o.user ? `회원 ${o.user}` : '비회원'}</span></b>
                  <p className="t-sm">{first?.name ?? '상품'}{o.items.length > 1 ? ` 외 ${o.items.length - 1}건` : ''}</p>
                  <p className="t-sm t-muted">{won(o.sum.total)} · {PAY_LABEL[o.pay]}</p>
                </div>
                <span className={`order__state is-${o.state}`}>{stateOf(o)}{o.confirmed && <small> · 구매 확정</small>}</span>
                <div className="adm-act">
                  {NEXT_STATE[o.state] && <button className="btn btn--primary btn--sm" type="button" aria-label={`${o.buyer.name}님 주문 ${NEXT_LABEL[o.state]}`} onClick={() => advance(o)}>{NEXT_LABEL[o.state]}</button>}
                  {o.state === 'ready' && <button className="btn btn--primary btn--sm" type="button" aria-label={`${o.buyer.name}님 주문 발송 처리`} onClick={() => setForm({ no: o.no, kind: 'ship' })}>발송 처리</button>}
                  {o.state === 'ship' && <button className="btn btn--line btn--sm" type="button" aria-label={`${o.buyer.name}님 주문 송장번호 수정`} onClick={() => setForm({ no: o.no, kind: 'ship' })}>송장 수정</button>}
                  {o.state === 'return' && !o.returned && <button className="btn btn--primary btn--sm" type="button" aria-label={`${o.buyer.name}님 주문 반품 완료 처리`} onClick={() => finish(o)}>반품 완료 처리</button>}
                  {(o.state === 'pay' || o.state === 'ready') && <button className="btn btn--line btn--sm" type="button" aria-label={`${o.buyer.name}님 주문 취소`} onClick={() => setForm({ no: o.no, kind: 'cancel' })}>주문 취소</button>}
                </div>
              </div>
              {form?.no === o.no && form.kind === 'ship' && ['ready', 'ship'].includes(o.state) && <ShipForm o={o} close={() => setForm(null)} />}
              {form?.no === o.no && form.kind === 'cancel' && ['pay', 'ready'].includes(o.state) && <CancelForm o={o} close={() => setForm(null)} />}
              <details className="adm-more">
                <summary>주문 상세</summary>
                <OrderItems items={o.items} />
                <Contact o={o} />
                <dl className="spec">
                  {o.ship.memo && <><dt>배송 메모</dt><dd>{o.ship.memo}</dd></>}
                  {o.note && <><dt>요청사항</dt><dd>{o.note}</dd></>}
                  {o.tracking && <><dt>송장번호</dt><dd>{o.tracking}</dd></>}
                  {(o.unpaid || o.sellerCancel) && <><dt>취소 사유</dt><dd>{cancelNote(o)}</dd></>}
                  {o.pay === 'bank' && <><dt>입금자</dt><dd>{o.depositor}</dd></>}
                </dl>
              </details>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="orders__empty">이 상태의 주문이 없습니다.</p>}
    </section>
  );
}

const COURIERS = ['CJ대한통운', '우체국택배', '한진택배', '롯데택배'];
const CANCEL_REASONS = ['상품 품절', '고객 요청', '배송할 수 없는 지역', '가격 표시 오류'];

/** 발송 처리 · 송장번호 수정 */
function ShipForm({ o, close }: { o: Order; close: () => void }) {
  const demo = useDemo();
  const [old, oldNo] = (o.tracking ?? '').split(' ');
  const [courier, setCourier] = useState(old || COURIERS[0]);
  const f = useForm({ 's-no': oldNo ?? '' }, { 's-no': v => (isTrackingNo(v) ? '' : '송장번호 숫자 10~14자리를 입력해 주세요.') });
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { focusFirst(bad); return; }
    if (!demo.shipOrder(o.no, courier, f.values['s-no'])) return;
    toast(o.state === 'ready' ? `${o.buyer.name}님 주문을 ‘배송 중’ 상태로 바꿨습니다.` : '송장번호를 고쳤습니다.');
    close();
  };
  return (
    <form className="mform adm-act-form" noValidate onSubmit={save} aria-label={o.state === 'ready' ? '발송 처리' : '송장번호 수정'}>
      <div className="field">
        <label className="field__label" htmlFor="s-courier">택배사</label>
        <select className="select" id="s-courier" autoFocus value={courier} onChange={e => setCourier(e.target.value)}>{COURIERS.map(c => <option key={c}>{c}</option>)}</select>
      </div>
      <Field label="송장번호" req autoComplete="off" inputMode="numeric" placeholder="숫자 10~14자리" hint="데모라 아무 숫자나 넣어도 됩니다." {...f.bind('s-no', x => digits(x, 14))} />
      <div className="adm-act">
        <button className="btn btn--primary btn--sm" type="submit">{o.state === 'ready' ? '배송 중으로 바꾸기' : '저장'}</button>
        <button className="btn btn--line btn--sm" type="button" onClick={close}>닫기</button>
      </div>
    </form>
  );
}

/** 판매자가 주문 취소: 고른 이유는 손님에게도 보임 */
function CancelForm({ o, close }: { o: Order; close: () => void }) {
  const demo = useDemo();
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (demo.adminCancel(o.no, reason)) toast(`주문을 취소했습니다.${o.state === 'pay' ? '' : ' 데모라 실제 환불은 없습니다.'}`);
    close();
  };
  return (
    <form className="mform adm-act-form" noValidate onSubmit={save} aria-label="주문 취소">
      <div className="field">
        <label className="field__label" htmlFor="c-reason">취소 이유</label>
        <select className="select" id="c-reason" autoFocus aria-describedby="c-reason-msg" value={reason} onChange={e => setReason(e.target.value)}>{CANCEL_REASONS.map(r => <option key={r}>{r}</option>)}</select>
        <p className="field__msg" id="c-reason-msg">이유는 손님에게도 보입니다. 취소하면 되돌릴 수 없습니다.</p>
      </div>
      <div className="adm-act">
        <button className="btn btn--primary btn--sm" type="submit">이 주문 취소하기</button>
        <button className="btn btn--line btn--sm" type="button" onClick={close}>닫기</button>
      </div>
    </form>
  );
}

/** 연락처 · 주소: 가려 두고, 필요할 때만 펼쳐 봄(작업 기록에 남음) */
function Contact({ o }: { o: Order }) {
  const demo = useDemo();
  const [open, setOpen] = useState(false);
  const { buyer: b, ship: s } = o;
  return (
    <>
      <dl className="spec">
        <dt>주문자</dt><dd>{b.name} · {open ? b.phone : maskPhone(b.phone)} · {open ? b.mail : maskMail(b.mail)}</dd>
        <dt>받는 분</dt><dd>{s.name} · {open ? s.phone : maskPhone(s.phone)}</dd>
        <dt>주소</dt><dd>{open ? `(${s.zip}) ${s.a1} ${s.a2}` : maskAddr(s.a1)}</dd>
      </dl>
      <button className="btn btn--text adm-reveal" type="button" aria-expanded={open} onClick={() => setOpen(!open && demo.adminReveal(o.no))}>{open ? '연락처 · 주소 가리기' : '연락처 · 주소 보기'}</button>
    </>
  );
}

// =============== 작업 기록 ===============
function Log() {
  const list = useDemo().adminLog();
  return (
    <section className="my-sec" aria-label="작업 기록 목록">
      <p className="t-sm t-muted">로그인, 주문 처리, 상품 저장, 답변, 개인정보 보기를 최근 200건까지 이 브라우저에 남깁니다.</p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="작업 기록 표">
        <table className="point-table adm-log">
          <thead><tr><th scope="col">시각</th><th scope="col">한 일</th></tr></thead>
          <tbody>{list.map((l, i) => <tr key={list.length - i}><td>{dot(new Date(l.at))} {new Date(l.at).toTimeString().slice(0, 5)}</td><td>{l.t}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

// =============== 문의 답변 ===============
function Questions() {
  const demo = useDemo();
  const [waitOnly, setWaitOnly] = useState(false);
  const answers = demo.answers();
  const list = readablePosts(demo.posts()).flatMap(p => (p.kind !== 'qna' ? [] : [{
    id: p.id, title: p.title, secret: p.secret,
    who: p.seed?.w ?? p.user!.w, date: p.seed?.d ?? p.user!.d, cate: p.seed?.c ?? p.user!.cate,
    pid: p.seed?.p ?? p.user!.pid, body: p.seed?.q ?? p.user!.body, photos: p.user?.photos ?? [],
    answer: answers[p.id] || p.seed?.a || '',
  }]));
  const wait = list.filter(q => !q.answer);
  const shown = waitOnly ? wait : list;
  return (
    <section className="my-sec" aria-label="문의 목록">
      <div className="bd-cates" role="group" aria-label="답변 상태">
        <button type="button" aria-pressed={!waitOnly} onClick={() => setWaitOnly(false)}>전체 {list.length}</button>
        <button type="button" aria-pressed={waitOnly} onClick={() => setWaitOnly(true)}>답변 대기 {wait.length}</button>
      </div>
      <ul className="orders">{shown.map(q => <Question key={q.id} q={q} />)}</ul>
      {!shown.length && <p className="orders__empty">답변을 기다리는 문의가 없습니다.</p>}
    </section>
  );
}

function Question({ q }: { q: { id: string; title: string; secret: boolean; who: string; date: string; cate: string; pid: string; body: string; photos: string[]; answer: string } }) {
  const demo = useDemo();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(q.answer);
  const [err, setErr] = useState('');
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!demo.saveAnswer(q.id, text)) { setErr('답변을 입력해 주세요.'); document.getElementById(`a-${q.id}`)?.focus(); return; }
    setErr('');
    setOpen(false);
    toast('답변을 등록했습니다.', to.post(q.id), '글 보기');
  };
  return (
    <li className="order">
      <div className="order__head">
        <time dateTime={q.date}>{dot(q.date)}</time>
        <span className="t-muted">{q.cate} · {q.who}{byId(q.pid) && ` · ${byId(q.pid)!.name}`}</span>
        <span className={`state adm-state${q.answer ? ' is-done' : ''}`}>{q.answer ? '답변 완료' : '답변 대기'}</span>
      </div>
      <h2 className="adm-q">{q.secret && <><LockIcon /><span className="sr-only">비밀글</span></>}{q.title}</h2>
      <p className="adm-text">{q.body}</p>
      {q.photos.length > 0 && <ul className="thumbs">{q.photos.map((src, i) => <li key={i}><img src={src} alt={`첨부 사진 ${i + 1}`} /></li>)}</ul>}
      {open ? (
        <form className="mform" noValidate onSubmit={save}>
          <div className={`field${err ? ' is-error' : ''}`}>
            <label className="field__label" htmlFor={`a-${q.id}`}>답변</label>
            <textarea className="input wform__text adm-answer" id={`a-${q.id}`} autoFocus maxLength={1000} aria-invalid={!!err} aria-describedby={`a-${q.id}-msg`} value={text} onChange={e => setText(e.target.value)} />
            <p className="field__msg" id={`a-${q.id}-msg`}>{err}</p>
          </div>
          <div className="adm-act">
            <button className="btn btn--primary btn--sm" type="submit">답변 등록</button>
            <button className="btn btn--line btn--sm" type="button" onClick={() => { setOpen(false); setText(q.answer); setErr(''); }}>닫기</button>
          </div>
        </form>
      ) : (
        <>
          {q.answer && <div className="answer"><p className="answer__who">ESSAINE 답변</p><p className="adm-text">{q.answer}</p></div>}
          <div className="adm-act"><button className={`btn btn--sm ${q.answer ? 'btn--line' : 'btn--primary'}`} type="button" aria-label={`${q.title} ${q.answer ? '답변 고치기' : '답변 쓰기'}`} onClick={() => setOpen(true)}>{q.answer ? '답변 고치기' : '답변 쓰기'}</button></div>
        </>
      )}
    </li>
  );
}
