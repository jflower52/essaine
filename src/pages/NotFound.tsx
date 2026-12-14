// 없는 주소 · 없는 상품
import { Link } from 'react-router-dom';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

/** 받침이 있으면 '을', 없으면 '를' */
const eul = (w: string) => ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');

export default function NotFound({ what = '페이지' }: { what?: string }) {
  const title = `${what}${eul(what)} 찾을 수 없습니다`;
  useTitle(title);
  return (
    <main id="main" className="container join">
      <div className="join__head"><h1 className="t-h2 t-ko-head">{title}</h1></div>
      <p className="t-muted">주소가 바뀌었거나 판매가 끝났을 수 있습니다.</p>
      <div className="join__done-cta">
        <Link className="btn btn--primary" to={to.list()}>전체 상품 보기</Link>
        <Link className="btn btn--line" to={to.home}>메인으로</Link>
      </div>
    </main>
  );
}
