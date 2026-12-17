// 수량 입력 칸 (장바구니 · 상품 상세 공통): 입력 중에는 비워 둘 수 있고, 칸을 벗어나면 1~9로 맞춤
import { useState } from 'react';
import { clamp } from '../lib/format';

interface Props { value: number; label: string; onChange: (q: number) => void }

export default function QtyInput({ value, label, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number" min={1} max={9} aria-label={label}
      value={draft ?? value}
      onChange={e => {
        const n = Number(e.target.value);
        setDraft(e.target.value);
        if (Number.isInteger(n) && n >= 1 && n <= 9) onChange(n);
      }}
      onBlur={() => {
        if (draft !== null) onChange(clamp(Math.trunc(Number(draft)) || 1, 1, 9));
        setDraft(null);
      }}
    />
  );
}
