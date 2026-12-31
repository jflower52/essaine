// 회원가입: 약관 동의 · 정보 입력(아이디 중복 확인, 비밀번호 조건) · 가입 완료
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useDemo } from '../store/demoStore';
import Field, { pwRules, PwRules } from '../components/Field';
import { formatPhone, isOver14, RE } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const TERMS: [id: string, label: string, req: boolean, desc: string][] = [
  ['t-use', '[필수] 이용약관 동의', true, '쇼핑몰 이용 조건, 주문·결제·배송·반품에 관한 회사와 회원의 권리와 의무를 정합니다.'],
  ['t-privacy', '[필수] 개인정보 수집·이용 동의', true, '수집 항목: 아이디, 비밀번호, 이름, 휴대폰 번호, 이메일, 생년월일(선택), 주문할 때 받는 분 이름 · 연락처 · 주소 · 목적: 회원 관리, 주문·배송 · 보관: 탈퇴 시까지'],
  ['t-age', '[필수] 만 14세 이상입니다', true, ''],
  ['t-mkt', '[선택] 쇼핑 정보 수신 동의 (문자·이메일)', false, '신상품과 할인 소식을 보내 드립니다. 동의하지 않아도 가입할 수 있습니다.'],
];
const ID_RE = /^[a-z0-9]{4,16}$/;
const RESERVED = ['essaine', 'admin', 'test'];

const validDate = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] && d < new Date() && +m[1] > 1900;
};
const formatBirth = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 4), d.slice(4, 6), d.slice(6)].filter(Boolean).join('-'); };

export default function Join() {
  useTitle('회원가입');
  const demo = useDemo();
  const [terms, setTerms] = useState<Record<string, boolean>>({});
  const [termsMsg, setTermsMsg] = useState('');
  const [checkedId, setCheckedId] = useState('');
  const [idOk, setIdOk] = useState('');
  const [idNeedCheck, setIdNeedCheck] = useState(false);
  const [summary, setSummary] = useState('');
  const [joined, setJoined] = useState('');
  const [wasIn] = useState(!!demo.user());
  const toOrder = useSearchParams()[0].get('next') === to.order; // 주문서에서 로그인을 거쳐 온 경우
  const allRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const f = useForm({ 'j-id': '', 'j-pw': '', 'j-pw2': '', 'j-name': '', 'j-phone': '', 'j-mail': '', 'j-birth': '' }, {
    'j-id': v => (!v ? '아이디를 입력해 주세요.' : !ID_RE.test(v) ? '영문 소문자와 숫자 4~16자로 입력해 주세요.' : RESERVED.includes(v) || demo.findUser(u => u.id === v) ? '이미 사용 중인 아이디입니다.' : ''),
    'j-pw': (v, all) => (!v ? '비밀번호를 입력해 주세요.' : Object.values(pwRules(v, all['j-id'])).every(Boolean) ? '' : '비밀번호 조건을 모두 채워 주세요.'),
    'j-pw2': (v, all) => (!v ? '비밀번호를 한 번 더 입력해 주세요.' : v !== all['j-pw'] ? '비밀번호가 일치하지 않습니다.' : ''),
    'j-name': v => (!v ? '이름을 입력해 주세요.' : RE.name.test(v) ? '' : '이름은 한글 또는 영문 2자 이상으로 입력해 주세요.'),
    'j-phone': v => (!v ? '휴대폰 번호를 입력해 주세요.' : RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
    'j-mail': v => (!v ? '이메일을 입력해 주세요.' : RE.mail.test(v) ? '' : '이메일 주소 형식을 확인해 주세요.'),
    'j-birth': v => (!v ? '' : !validDate(v) ? '생년월일을 YYYY-MM-DD 형식으로 입력해 주세요.' : isOver14(v) ? '' : '만 14세 이상만 가입할 수 있습니다.'),
  });
  const v = f.values;
  const reqOk = TERMS.filter(t => t[2]).every(([id]) => terms[id]);
  const nOn = TERMS.filter(([id]) => terms[id]).length;

  useEffect(() => { if (joined) { window.scrollTo({ top: 0 }); doneRef.current?.focus(); } }, [joined]);
  useEffect(() => { if (reqOk) setTermsMsg(''); }, [reqOk]);

  // 아이디를 바꾸면 중복 확인을 다시
  const idBind = f.bind('j-id');
  const idError = idBind.error || (idNeedCheck ? '아이디 중복 확인을 해 주세요.' : '');

  const dupCheck = () => {
    f.touch('j-id');
    if (!f.errorOf('j-id')) { setCheckedId(v['j-id']); setIdOk('사용할 수 있는 아이디입니다.'); setIdNeedCheck(false); }
    else setIdOk('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (!bad.includes('j-id') && checkedId !== v['j-id']) { bad.unshift('j-id'); setIdNeedCheck(true); }
    setTermsMsg(reqOk ? '' : '필수 약관에 모두 동의해 주세요.');
    const n = bad.length + (reqOk ? 0 : 1);
    setSummary(n ? `입력 내용을 확인해 주세요. ${n}곳을 고쳐야 합니다.` : '');
    if (!reqOk) { allRef.current?.focus(); return; }
    if (bad.length) { focusFirst(bad); return; }
    const t = (k: keyof typeof v) => v[k].trim();
    demo.join({ id: t('j-id'), pw: v['j-pw'], name: t('j-name'), phone: t('j-phone'), mail: t('j-mail'), birth: t('j-birth') });
    setJoined(t('j-name'));
  };

  if (wasIn) return <Navigate to={to.mypage()} replace />;
  return (
    <main id="main" className="container join">
      <div className="join__head">
        <h1 className="t-h2 t-ko-head">회원가입</h1>
        <ol className="steps" aria-label="가입 단계">
          <li aria-current={joined ? undefined : 'step'}><span>01</span>약관 동의·정보 입력</li>
          <li aria-current={joined ? 'step' : undefined}><span>02</span>가입 완료</li>
        </ol>
      </div>

      {joined ? (
        <div className="join__done" ref={doneRef} tabIndex={-1}>
          <h2 className="t-h2 t-ko-head">{joined}님, 가입을 환영합니다</h2>
          <p>첫 구매 10% 쿠폰을 드렸고, 자동으로 로그인했습니다. 쿠폰은 주문서에서 바로 쓸 수 있습니다.</p>
          <div className="join__done-cta"><Link className="btn btn--primary" to={toOrder ? to.order : to.list('new')}>{toOrder ? '주문 계속하기' : '신상품 보러 가기'}</Link><Link className="btn btn--line" to={to.mypage()}>마이페이지</Link></div>
          <p className="t-sm t-muted">가입 정보는 이 브라우저에만 저장되는 데모 데이터입니다. 실제 비밀번호는 쓰지 마세요.</p>
        </div>
      ) : (
        <>
          <div className="perk"><b>가입 혜택</b><span>첫 구매 10% 쿠폰</span><span>구매 금액 1% 적립</span><span>1년 무료 수선</span></div>
          <p className="t-sm t-muted">데모 사이트입니다. 다른 곳에서 쓰는 비밀번호나 실제 개인정보는 넣지 마세요. 입력한 내용은 이 브라우저에만 저장됩니다.</p>
          <form className="mform join__form" noValidate onSubmit={submit}>
            <fieldset className="terms">
              <legend className="mform__title">약관 동의</legend>
              <label className="check terms__all">
                <input
                  type="checkbox" checked={nOn === TERMS.length}
                  ref={el => { allRef.current = el; if (el) el.indeterminate = nOn > 0 && nOn < TERMS.length; }}
                  onChange={e => setTerms(Object.fromEntries(TERMS.map(([id]) => [id, e.target.checked])))}
                  aria-describedby="terms-msg"
                /> 전체 동의합니다
              </label>
              <ul>
                {TERMS.map(([id, label, req, desc]) => (
                  <li key={id}>
                    <label className="check"><input type="checkbox" id={id} name={id} required={req} checked={!!terms[id]} onChange={e => setTerms(s => ({ ...s, [id]: e.target.checked }))} /> {label}</label>
                    {desc && <details><summary>내용 보기</summary><p>{desc}</p></details>}
                  </li>
                ))}
              </ul>
              <p className="field__msg" id="terms-msg">{termsMsg}</p>
            </fieldset>

            <fieldset>
              <legend className="mform__title">회원 정보</legend>
              <Field
                label="아이디" req autoComplete="username" hint="영문 소문자와 숫자 4~16자"
                {...idBind} error={idError} ok={!idError && checkedId === v['j-id'] ? idOk : ''}
                onChange={e => { f.set('j-id', e.target.value); setIdOk(''); setIdNeedCheck(false); }}
                after={<button className="btn btn--line btn--sm" type="button" onClick={dupCheck}>중복 확인</button>}
              />
              <Field label="비밀번호" req type="password" autoComplete="new-password" reveal {...f.bind('j-pw')} />
              <PwRules pw={v['j-pw']} id={v['j-id']} />
              <Field label="비밀번호 확인" req type="password" autoComplete="new-password" {...f.bind('j-pw2')} ok={v['j-pw2'] && !f.errorOf('j-pw2') && f.touched['j-pw2'] ? '비밀번호가 일치합니다.' : ''} />
              <Field label="이름" req autoComplete="name" {...f.bind('j-name')} />
              <Field label="휴대폰 번호" req type="tel" autoComplete="tel" placeholder="010-0000-0000" inputMode="numeric" {...f.bind('j-phone', formatPhone)} />
              <Field label="이메일" req type="email" autoComplete="email" placeholder="name@example.com" hint="주문·배송 안내를 이 주소로 보내 드립니다." {...f.bind('j-mail')} />
              <Field label="생년월일 (선택)" autoComplete="bday" placeholder="YYYY-MM-DD" hint="생일 달에 5,000원 쿠폰을 드립니다. 7만원 이상 살 때 쓸 수 있습니다." inputMode="numeric" {...f.bind('j-birth', formatBirth)} />
            </fieldset>

            <button className="btn btn--primary btn--block" type="submit">가입하기</button>
            <p className="field__msg mform__summary" role="alert">{summary}</p>
          </form>
        </>
      )}
    </main>
  );
}
