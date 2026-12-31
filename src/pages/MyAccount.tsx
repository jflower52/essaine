// 마이페이지 · 회원 정보: 정보 수정 · 비밀번호 변경 · 탈퇴
import { useState } from 'react';
import type { FormEvent } from 'react';
import type { User } from '../data/types';
import { useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import Field, { pwRules, PwRules } from '../components/Field';
import { birthError, dot, formatBirth, formatPhone, maskPhone, RE, ymd } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';

const MODES = { info: '정보 수정', pw: '비밀번호 변경', leave: '회원 탈퇴' } as const;
type Mode = keyof typeof MODES;
interface FormProps { u: User; close: () => void }

export default function MyAccount({ u }: { u: User }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const close = () => {
    setMode(null);
    setTimeout(() => document.getElementById(`acct-${mode}`)?.focus(), 0);
  };
  const Form = mode && { info: InfoForm, pw: PwForm, leave: LeaveForm }[mode];
  return (
    <section className="my-sec" id="account" aria-labelledby="account-title">
      <div className="my-sec__head"><h2 className="my-sec__title" id="account-title">회원 정보</h2></div>
      <div className="addr">
        <div>
          <p><b>{u.name}</b> <span className="t-sm t-muted">{u.id}</span></p>
          <p className="t-sm t-muted">{maskPhone(u.phone)} · {u.mail}</p>
          <p className="t-sm t-muted">쇼핑 정보 수신: {u.mkt ? `동의함 (${dot(u.mkt)})` : '동의 안 함'}</p>
        </div>
        <div className="acct__act">
          {(Object.keys(MODES) as Mode[]).map(m => <button key={m} className="btn btn--text" type="button" id={`acct-${m}`} aria-expanded={mode === m} onClick={() => setMode(m)}>{MODES[m]}</button>)}
        </div>
      </div>
      {Form && <Form u={u} close={close} />}
    </section>
  );
}

const Actions = ({ close, label }: { close: () => void; label: string }) => (
  <div className="addr-form__act"><button className="btn btn--line btn--sm" type="button" onClick={close}>취소</button><button className="btn btn--primary btn--sm" type="submit">{label}</button></div>
);

function InfoForm({ u, close }: FormProps) {
  const demo = useDemo();
  const [mkt, setMkt] = useState(!!u.mkt);
  const f = useForm({ 'm-name': u.name, 'm-phone': u.phone, 'm-mail': u.mail, 'm-birth': u.birth ?? '' }, {
    'm-name': v => (RE.name.test(v) ? '' : '이름은 한글 또는 영문 2자 이상으로 입력해 주세요.'),
    'm-phone': v => (RE.phone.test(v) ? '' : '휴대폰 번호를 정확히 입력해 주세요.'),
    'm-mail': v => (RE.mail.test(v) ? '' : '이메일 주소 형식을 확인해 주세요.'),
    'm-birth': birthError,
  });
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { focusFirst(bad); return; }
    demo.updateUser({ name: f.values['m-name'].trim(), phone: f.values['m-phone'], mail: f.values['m-mail'].trim(), birth: f.values['m-birth'], mkt: mkt ? u.mkt || ymd(new Date()) : '' });
    close();
    // 수신 동의를 바꾸면 처리한 날짜와 결과를 알림
    toast(`회원 정보를 저장했습니다.${mkt === !!u.mkt ? '' : ` ${dot(new Date())} 쇼핑 정보 수신 ${mkt ? '동의' : '거부'}를 처리했습니다.`}`);
  };
  return (
    <form className="mform addr-form" noValidate onSubmit={save} aria-label={MODES.info}>
      <div className="addr-form__grid">
        <Field label="이름" req autoFocus autoComplete="name" {...f.bind('m-name')} />
        <Field label="휴대폰 번호" req type="tel" autoComplete="tel" placeholder="010-0000-0000" inputMode="numeric" {...f.bind('m-phone', formatPhone)} />
        <Field label="이메일" req type="email" autoComplete="email" {...f.bind('m-mail')} />
        <Field label="생년월일 (선택)" autoComplete="bday" placeholder="YYYY-MM-DD" hint="생일 달에 5,000원 쿠폰을 드립니다." inputMode="numeric" {...f.bind('m-birth', formatBirth)} />
      </div>
      <label className="check"><input type="checkbox" id="m-mkt" checked={mkt} onChange={e => setMkt(e.target.checked)} /> 쇼핑 정보(광고) 수신 동의 (문자·이메일)</label>
      <Actions close={close} label="저장" />
    </form>
  );
}

function PwForm({ u, close }: FormProps) {
  const demo = useDemo();
  const [err, setErr] = useState('');
  const f = useForm({ 'm-cur': '', 'm-pw': '', 'm-pw2': '' }, {
    'm-cur': v => (v ? '' : '지금 비밀번호를 입력해 주세요.'),
    'm-pw': (v, all) => (!Object.values(pwRules(all['m-pw'], u.id)).every(Boolean) ? '비밀번호 조건을 모두 채워 주세요.' : v === all['m-cur'] ? '지금과 다른 비밀번호를 입력해 주세요.' : ''),
    'm-pw2': (v, all) => (v && all['m-pw2'] === all['m-pw'] ? '' : '새 비밀번호와 똑같이 입력해 주세요.'),
  });
  const save = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { focusFirst(bad); return; }
    const why = demo.changePassword(f.values['m-cur'], f.values['m-pw']);
    if (why) { setErr(why); focusFirst(['m-cur']); return; }
    close();
    toast('비밀번호를 바꿨습니다.');
  };
  const cur = f.bind('m-cur');
  return (
    <form className="mform addr-form" noValidate onSubmit={save} aria-label={MODES.pw}>
      <Field label="지금 비밀번호" req autoFocus type="password" autoComplete="current-password" reveal {...cur} error={cur.error || err} onChange={e => { cur.onChange(e); setErr(''); }} />
      <Field label="새 비밀번호" req type="password" autoComplete="new-password" reveal {...f.bind('m-pw')} />
      <PwRules pw={f.values['m-pw']} id={u.id} />
      <Field label="새 비밀번호 확인" req type="password" autoComplete="new-password" {...f.bind('m-pw2')} />
      <Actions close={close} label="바꾸기" />
    </form>
  );
}

function LeaveForm({ close }: FormProps) {
  const demo = useDemo();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const leave = (e: FormEvent) => {
    e.preventDefault();
    const why = demo.leave(pw); // 탈퇴하면 MyPage가 메인으로 보냄
    if (why) { setErr(why); focusFirst(['m-leave']); return; }
    toast('탈퇴했습니다. 그동안 이용해 주셔서 감사합니다.');
  };
  return (
    <form className="mform addr-form" noValidate onSubmit={leave} aria-label={MODES.leave}>
      <p className="t-sm">탈퇴하면 회원 정보, 주문 내역, 쿠폰, 적립금이 지워지고 되돌릴 수 없습니다. 게시판에 쓴 글은 남습니다.</p>
      <Field id="m-leave" label="비밀번호" req autoFocus type="password" autoComplete="current-password" reveal value={pw} error={err} onChange={e => { setPw(e.target.value); setErr(''); }} />
      <Actions close={close} label="탈퇴하기" />
    </form>
  );
}
