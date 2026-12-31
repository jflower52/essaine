// 산 상품 · 후기의 상품 링크: 숨긴 상품은 상세 화면이 없으므로 링크 없이 보여 줌
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../data/types';
import { to } from '../lib/routes';

export default function ProductLink({ p, className, children }: { p: Product; className: string; children: ReactNode }) {
  return p.hidden
    ? <span className={`${className} is-plain`}>{children}</span>
    : <Link className={className} to={to.product(p.id)}>{children}</Link>;
}
