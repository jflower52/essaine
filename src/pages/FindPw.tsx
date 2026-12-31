// 비밀번호 찾기: 본인 확인(아이디 · 이름 · 휴대폰) → 새 비밀번호 정하기
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useDemo } from '../store/demoStore';
import Field, { pwRules, PwRules } from '../components/Field';
import FindHead from '../components/FindHead';
import { formatPhone, RE } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

export default function FindPw() {
  useTitle('비밀번호 찾기');
  const demo = useDemo();
  const [step, setStep] = useState<'verify' | 'reset' | 'done'>('verify');
  const [userId, setUserId] = useState('');
  const [msg, setMsg] = useState('');
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step === 'reset') document.getElementById('j-pw')?.focus();
    if (step === 'done') result.current?.focus();
  }, [step]);

  const who = useForm({ 'p-id': '', 'p-name': '', 'p-phone': '' }, {
    'p-id': v => (v ? '' : '아이디를 입력해 주세요.'),
    'p-name': v => (RE.name.test(v) ? '' : '이름을 입력해 주세요.'),
    'p-phone': v => (RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
  });
  const pw = useForm({ 'j-pw': '', 'j-pw2': '' }, {
    'j-pw': (v, all) => (!v ? '비밀번호를 입력해 주세요.' : Object.values(pwRules(all['j-pw'], userId)).every(Boolean) ? '' : '비밀번호 조건을 모두 채워 주세요.'),
    'j-pw2': (v, all) => (!v ? '비밀번호를 한 번 더 입력해 주세요.' : all['j-pw2'] !== all['j-pw'] ? '비밀번호가 일치하지 않습니다.' : ''),
  });

  const verify = (e: FormEvent) => {
    e.preventDefault();
    const bad = who.validate();
    if (bad.length) { setMsg(''); focusFirst(bad); return; }
    const t = (k: keyof typeof who.values) => who.values[k].trim();
    const u = demo.findUser(x => x.id === t('p-id') && x.name === t('p-name') && x.phone === t('p-phone'));
    if (!u) { setMsg('아이디, 이름, 휴대폰 번호가 일치하는 회원이 없습니다.'); return; }
    if (u.id === 'demo') { setMsg('데모 계정의 비밀번호는 바꿀 수 없습니다. demo / demo1234로 로그인해 주세요.'); return; }
    setUserId(u.id);
    setStep('reset');
  };
  const reset = (e: FormEvent) => {
    e.preventDefault();
    const bad = pw.validate();
    if (bad.length) { focusFirst(bad); return; }
    demo.setPassword(userId, pw.values['j-pw']);
    setStep('done');
  };

  return (
    <main id="main" className="container join find">
      <FindHead cur="pw" />
      {step === 'verify' && (
        <form className="mform" noValidate onSubmit={verify}>
          <p className="t-sm t-muted">아이디와 가입할 때 적은 이름, 휴대폰 번호가 맞으면 새 비밀번호를 정할 수 있습니다.</p>
          <Field label="아이디" req autoComplete="username" {...who.bind('p-id')} />
          <Field label="이름" req autoComplete="name" {...who.bind('p-name')} />
          <Field label="휴대폰 번호" req type="tel" autoComplete="tel" placeholder="010-0000-0000" inputMode="numeric" {...who.bind('p-phone', formatPhone)} />
          <button className="btn btn--primary btn--block" type="submit">본인 확인</button>
          <p className={`mform__done${msg ? ' is-err' : ''}`} role="status">{msg}</p>
        </form>
      )}
      {step === 'reset' && (
        <form className="mform" noValidate onSubmit={reset}>
          <p className="t-sm"><b>{userId}</b> 계정의 새 비밀번호를 정해 주세요.</p>
          <Field label="새 비밀번호" req type="password" autoComplete="new-password" reveal {...pw.bind('j-pw')} />
          <PwRules pw={pw.values['j-pw']} id={userId} />
          <Field label="새 비밀번호 확인" req type="password" autoComplete="new-password" {...pw.bind('j-pw2')} />
          <button className="btn btn--primary btn--block" type="submit">비밀번호 바꾸기</button>
        </form>
      )}
      {step === 'done' && (
        <div className="find__result" ref={result} tabIndex={-1}>
          <p>비밀번호를 바꿨습니다. 새 비밀번호로 로그인해 주세요.</p>
          <div className="join__done-cta"><Link className="btn btn--primary" to={to.login()}>로그인</Link></div>
        </div>
      )}
    </main>
  );
}
