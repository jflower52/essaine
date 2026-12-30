// 푸터 · 데모 데이터 초기화
import { Link, useNavigate } from 'react-router-dom';
import { CATS } from '../data/products';
import { demo } from '../store/demoStore';
import { to } from '../lib/routes';

export default function Footer() {
  const navigate = useNavigate();
  const reset = () => {
    if (!window.confirm('장바구니, 회원, 주문, 게시글, 관리자가 고친 상품을 처음 상태로 되돌릴까요?')) return;
    demo.reset();
    navigate(to.home);
    window.scrollTo({ top: 0 });
  };
  return (
    <footer className="ft">
      <div className="container">
        <div className="ft__top">
          <div>
            <Link to={to.home} className="logo">ESSAINE</Link>
            <p className="ft__cs">02-000-0000</p>
            <p>평일 10:00 – 17:00 · 점심 12:30 – 13:30<br />주말·공휴일 휴무</p>
          </div>
          <div>
            <h2>Shop</h2>
            <ul>{CATS.map(c => <li key={c.slug}><Link to={to.list(c.slug)}>{c.ko}</Link></li>)}</ul>
          </div>
          <div>
            <h2>Help</h2>
            <ul>
              <li><Link to={to.board('notice')}>공지사항</Link></li>
              <li><Link to={to.board('qna')}>상품 Q&amp;A</Link></li>
              <li><Link to={to.board('review')}>구매 후기</Link></li>
              <li><Link to={to.mypage('#orders')}>주문 조회</Link></li>
            </ul>
          </div>
          <div>
            <h2>About</h2>
            <ul>
              <li><Link to={to.about}>브랜드 소개</Link></li>
              <li><Link to={to.lookbook}>룩북</Link></li>
              <li>이용약관</li>
              <li><Link to={to.post('n6')}><b>개인정보처리방침</b></Link></li>
            </ul>
          </div>
        </div>
        <div className="ft__biz">
          <p><span>상호 ESSAINE(가상 브랜드)</span><span>대표 홍길동</span><span>사업자등록번호 000-00-00000</span><span>통신판매업 신고 제0000-서울성동-0000호</span><br /><span>서울 성동구 성수이로</span><span>help@essaine.example</span></p>
          <p>© 2026 ESSAINE · 포트폴리오용 가상 쇼핑몰입니다 · Photos: Unsplash · React + TypeScript</p>
        </div>
        <div className="ft__demo">
          <p>장바구니, 회원, 주문, 게시글은 이 브라우저에만 저장되는 데모 데이터입니다. 실제 결제와 배송은 없습니다.</p>
          <Link className="btn btn--text" to={to.admin()}>관리자 화면</Link>
          <button className="btn btn--text" type="button" onClick={reset}>데모 데이터 처음으로</button>
        </div>
      </div>
    </footer>
  );
}
