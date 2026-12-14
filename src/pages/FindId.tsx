// 아이디 찾기: 이름 + 휴대폰 번호
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useDemo } from '../store/demoStore';
import Field from '../components/Field';
import FindHead from '../components/FindHead';
import { formatPhone, RE } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

export default function FindId() {
  useTitle('아이디 찾기');
  const demo = useDemo();
  const [found, setFound] = useState('');
  const [done, setDone] = useState('');
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => { if (found) result.current?.focus(); }, [found]);
  const f = useForm({ 'f-name': '', 'f-phone': '' }, {
    'f-name': v => (RE.name.test(v) ? '' : '이름을 입력해 주세요.'),
    'f-phone': v => (RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { setDone(''); focusFirst(bad); return; }
    const u = demo.findUser(x => x.name === f.values['f-name'].trim() && x.phone === f.values['f-phone'].trim());
    if (!u) { setDone('입력한 정보로 가입한 회원이 없습니다.'); return; }
    setFound(u.id.length > 4 ? u.id.slice(0, -2) + '**' : u.id.slice(0, 2) + '**');
  };
  return (
    <main id="main" className="container join find">
      <FindHead cur="id" />
      {found ? (
        <div className="find__result" ref={result} tabIndex={-1}>
          <p>가입한 아이디는 <b>{found}</b> 입니다.</p>
          <div className="join__done-cta"><Link className="btn btn--primary" to={to.login()}>로그인</Link><Link className="btn btn--line" to={to.findPw}>비밀번호 찾기</Link></div>
        </div>
      ) : (
        <form className="mform" noValidate onSubmit={submit}>
          <p className="t-sm t-muted">가입할 때 적은 이름과 휴대폰 번호를 입력해 주세요.</p>
          <Field label="이름" req autoComplete="name" {...f.bind('f-name')} />
          <Field label="휴대폰 번호" req type="tel" autoComplete="tel" placeholder="010-0000-0000" inputMode="numeric" {...f.bind('f-phone', formatPhone)} />
          <button className="btn btn--primary btn--block" type="submit">아이디 찾기</button>
          <p className={`mform__done${done ? ' is-err' : ''}`} role="status">{done}</p>
        </form>
      )}
    </main>
  );
}
