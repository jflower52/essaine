import { Link } from 'react-router-dom';
import { to } from '../lib/routes';

export default function FindHead({ cur }: { cur: 'id' | 'pw' }) {
  return (
    <div className="join__head">
      <h1 className="t-h2 t-ko-head">{cur === 'id' ? '아이디 찾기' : '비밀번호 찾기'}</h1>
      <nav className="find-tabs" aria-label="찾기 종류">
        <Link to={to.findId} aria-current={cur === 'id' ? 'page' : undefined}>아이디 찾기</Link>
        <Link to={to.findPw} aria-current={cur === 'pw' ? 'page' : undefined}>비밀번호 찾기</Link>
      </nav>
    </div>
  );
}
