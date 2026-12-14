// 주문 단계 표시: 장바구니 → 주문서 작성 → 주문 완료
const STEPS = ['장바구니', '주문서 작성', '주문 완료'];

export default function Steps({ cur }: { cur: number }) {
  return (
    <ol className="steps" aria-label="주문 단계">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === cur ? 'step' : undefined}><span>{String(i + 1).padStart(2, '0')}</span>{s}</li>
      ))}
    </ol>
  );
}
