// 데모 데이터 처음으로: 푸터와 저장 실패 경고가 같이 씀
import { useNavigate } from 'react-router-dom';
import { demo } from '../store/demoStore';
import { to } from './routes';

export const useReset = () => {
  const navigate = useNavigate();
  return () => {
    if (!window.confirm('장바구니, 회원, 주문, 게시글, 관리자가 고친 상품을 처음 상태로 되돌릴까요?')) return;
    demo.reset();
    navigate(to.home);
    window.scrollTo({ top: 0 });
  };
};
