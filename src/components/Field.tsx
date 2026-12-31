// 입력 칸: 라벨 · 입력 · 안내/오류 문구를 한 묶음으로
import { useState } from 'react';
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';
import { EyeIcon } from './Icons';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string;
  label: ReactNode;
  req?: boolean;
  hint?: ReactNode;
  error?: string;
  ok?: string;
  /** 입력 칸 오른쪽에 붙일 버튼 */
  after?: ReactNode;
  /** 비밀번호 보기 버튼 */
  reveal?: boolean;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
}

export default function Field({ id, label, req, hint, error, ok, after, reveal, type = 'text', className, ...rest }: FieldProps) {
  const [show, setShow] = useState(false);
  const msg = error || ok || hint || '';
  return (
    <div className={`field${error ? ' is-error' : ''}${!error && ok ? ' is-ok' : ''}${className ? ' ' + className : ''}`}>
      <label className="field__label" htmlFor={id}>{label}{req && <span className="req" aria-hidden="true">*</span>}</label>
      <div className="field__row">
        <input
          className="input"
          id={id}
          name={id}
          type={reveal && show ? 'text' : type}
          required={req}
          aria-invalid={error ? true : false}
          aria-describedby={`${id}-msg`}
          {...rest}
        />
        {reveal && (
          <button className="pw-toggle" type="button" aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'} aria-pressed={show} aria-controls={id} onClick={() => setShow(s => !s)}>
            <EyeIcon />
          </button>
        )}
        {after}
      </div>
      <p className="field__msg" id={`${id}-msg`}>{msg}</p>
    </div>
  );
}

/** 회원가입 · 비밀번호 바꾸기 공통: 비밀번호 조건 */
export const pwRules = (pw: string, id: string) => ({
  len: pw.length >= 8 && pw.length <= 16,
  mix: [/[a-zA-Z]/, /\d/, /[^a-zA-Z0-9]/].filter(r => r.test(pw)).length >= 2,
  same: !!pw && pw !== id,
  space: !!pw && !/\s/.test(pw),
});

export const PwRules = ({ pw, id }: { pw: string; id: string }) => {
  const r = pwRules(pw, id);
  return (
    <ul className="pw-rules" aria-label="비밀번호 조건">
      <li className={r.len ? 'is-ok' : ''}>8~16자</li>
      <li className={r.mix ? 'is-ok' : ''}>영문·숫자·특수문자 중 2가지 이상</li>
      <li className={r.same ? 'is-ok' : ''}>아이디와 다름</li>
      <li className={r.space ? 'is-ok' : ''}>공백 없음</li>
    </ul>
  );
};
