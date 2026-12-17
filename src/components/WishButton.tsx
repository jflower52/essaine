// 관심상품 하트: 같은 상품의 하트는 화면 어디서든 같은 상태
import { byId, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import { to } from '../lib/routes';
import { HeartIcon } from './Icons';

interface Props { id: string; className?: string }

export default function WishButton({ id, className = 'prd-card__wish' }: Props) {
  const demo = useDemo();
  const on = demo.isWish(id);
  return (
    <button
      className={className}
      type="button"
      aria-label={`${byId(id)?.name ?? ''} 관심상품`}
      aria-pressed={on}
      onClick={() => {
        const added = demo.toggleWish(id);
        toast(added ? '관심상품에 담았습니다.' : '관심상품에서 뺐습니다.', added ? to.mypage('#wish') : undefined, '관심상품 보기');
      }}
    >
      <HeartIcon />
    </button>
  );
}
