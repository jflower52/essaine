// 로그인 · 비회원 주문 조회
import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import Field from '../components/Field';
import { hash, img } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { safeNext, to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

type Tab = 'member' | 'guest';
const socialDemo = () => toast('데모에서는 간편 로그인을 쓸 수 없습니다. demo / demo1234로 로그인해 주세요.');

export default function Login() {
  useTitle('로그인');
  const demo = useDemo();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'guest' ? 'guest' : 'member');
  const tabs = useRef<Record<Tab, HTMLButtonElement | null>>({ member: null, guest: null });
  // 이미 로그인했으면 로그인 화면을 건너뜀 (비회원 주문 조회는 회원도 쓸 수 있음)
  if (demo.user() && tab === 'member') return <Navigate to={safeNext(params.get('next')) || to.mypage()} replace />;
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next: Tab = tab === 'member' ? 'guest' : 'member';
    setTab(next);
    tabs.current[next]?.focus();
  };
  const tabBtn = (k: Tab, label: string) => (
    <button ref={el => { tabs.current[k] = el; }} role="tab" id={`tab-${k}`} aria-controls={`panel-${k}`} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} type="button" onClick={() => setTab(k)} onKeyDown={onKey}>{label}</button>
  );

  return (
    <main id="main" className="member">
      <div className="member__img"><img src={img('1718837437808-f44095bff3f0', 1000, 1300)} alt="베이지 트렌치코트를 입고 회랑에 선 모델" width={1000} height={1300} /></div>
      <div className="member__body">
        <h1 className="t-h2 t-ko-head">로그인</h1>
        <div className="tabs" role="tablist" aria-label="로그인 방식">
          {tabBtn('member', '회원')}
          {tabBtn('guest', '비회원 주문 조회')}
        </div>
        <div role="tabpanel" id="panel-member" aria-labelledby="tab-member" hidden={tab !== 'member'}><MemberLogin /></div>
        <div role="tabpanel" id="panel-guest" aria-labelledby="tab-guest" hidden={tab !== 'guest'}><GuestLookup /></div>
      </div>
    </main>
  );
}

function MemberLogin() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [saveId, setSaveId] = useState(!!demo.state.savedId);
  const [done, setDone] = useState('');
  const f = useForm({ 'login-id': demo.state.savedId, 'login-pw': '' }, {
    'login-id': v => (v ? '' : '아이디를 입력해 주세요.'),
    'login-pw': v => (v ? '' : '비밀번호를 입력해 주세요.'),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { setDone(''); focusFirst(bad); return; }
    const u = demo.login(f.values['login-id'].trim(), f.values['login-pw']);
    if (!u) {
      setDone('아이디 또는 비밀번호가 맞지 않습니다. 데모 계정은 demo / demo1234 입니다.');
      (document.getElementById('login-pw') as HTMLInputElement | null)?.select();
      return;
    }
    demo.setSavedId(saveId ? u.id : '');
    navigate(safeNext(params.get('next')) || to.mypage(), { replace: true });
  };

  return (
    <>
      <div className="demo-acc">
        <p><b>데모 계정으로 둘러보기</b><span>아이디 demo · 비밀번호 demo1234</span></p>
        <button className="btn btn--line btn--sm" type="button" onClick={() => { f.setValues({ 'login-id': 'demo', 'login-pw': 'demo1234' }); document.getElementById('login-pw')?.focus(); }}>데모 계정 넣기</button>
      </div>
      <form className="mform" noValidate onSubmit={submit}>
        <Field label="아이디" req autoComplete="username" placeholder="아이디" {...f.bind('login-id')} />
        <Field label="비밀번호" req type="password" autoComplete="current-password" placeholder="비밀번호" reveal {...f.bind('login-pw')} />
        <div className="mform__row">
          <label className="check"><input type="checkbox" name="save-id" checked={saveId} onChange={e => setSaveId(e.target.checked)} /> 아이디 저장</label>
          <span className="mform__links"><Link to={to.findId}>아이디 찾기</Link><Link to={to.findPw}>비밀번호 찾기</Link></span>
        </div>
        <button className="btn btn--primary btn--block" type="submit">로그인</button>
        <p className={`mform__done${done ? ' is-err' : ''}`} role="status">{done}</p>
      </form>

      <div className="social">
        <p className="social__label"><span>간편 로그인</span></p>
        <button className="btn btn--line btn--block social__btn" type="button" onClick={socialDemo}><i style={{ '--dot': '#fee500' } as React.CSSProperties} aria-hidden="true" />카카오 계정으로 로그인</button>
        <button className="btn btn--line btn--block social__btn" type="button" onClick={socialDemo}><i style={{ '--dot': '#03c75a' } as React.CSSProperties} aria-hidden="true" />네이버 계정으로 로그인</button>
      </div>

      <div className="join-cta">
        <div><b>아직 회원이 아니신가요?</b><span>가입하면 첫 구매 10% 쿠폰과 1년 무료 수선을 드립니다.</span></div>
        <Link className="btn btn--line" to={{ pathname: to.join, search: params.get('next') === to.order ? `?next=${to.order}` : '' }}>회원가입</Link>
      </div>
    </>
  );
}

function GuestLookup() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [done, setDone] = useState('');
  const f = useForm({ 'g-name': '', 'g-order': '', 'g-pw': '' }, {
    'g-name': v => (v ? '' : '주문자 이름을 입력해 주세요.'),
    'g-order': v => (!v ? '주문번호를 입력해 주세요.' : /^\d{8}-\d{7}$/.test(v) ? '' : '주문번호 형식은 20261214-0000123 입니다.'),
    'g-pw': v => (v ? '' : '주문할 때 정한 비밀번호를 입력해 주세요.'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { setDone(''); focusFirst(bad); return; }
    const t = (k: keyof typeof f.values) => f.values[k].trim();
    const o = demo.order(t('g-order'));
    if (!o || o.user || o.buyer.name !== t('g-name') || o.guestPw !== hash(t('g-pw'))) {
      setDone('일치하는 비회원 주문이 없습니다. 주문자 이름, 주문번호, 비밀번호를 확인해 주세요.');
      return;
    }
    // 비밀번호를 확인한 경우에만 비회원 주문 상세가 열린다 (OrderDone의 guest 검사)
    navigate(to.orderDone(o.no), { state: { guest: true } });
  };
  return (
    <form className="mform" noValidate onSubmit={submit}>
      <Field label="주문자 이름" req autoComplete="name" {...f.bind('g-name')} />
      <Field label="주문번호" req placeholder="예: 20261214-0000123" hint="주문 완료 화면에 나온 번호입니다." {...f.bind('g-order')} />
      <Field label="비회원 주문 비밀번호" req type="password" autoComplete="off" reveal {...f.bind('g-pw')} />
      <button className="btn btn--primary btn--block" type="submit">주문 조회</button>
      <p className={`mform__done${done ? ' is-err' : ''}`} role="status">{done}</p>
    </form>
  );
}
