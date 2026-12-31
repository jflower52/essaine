// 상품 카드: 목록 · 메인 · 추천 영역 공통
import { Link } from 'react-router-dom';
import type { Product } from '../data/types';
import { img, saleRate, won } from '../lib/format';
import { to } from '../lib/routes';
import WishButton from './WishButton';

interface Props { p: Product; rank?: number }

export const badgeOf = (p: Product) => (p.soldout ? 'Sold out' : p.sale ? 'Sale' : p.newIn ? 'New' : '');
export const badgeClass = (b: string) => 'badge' + (b === 'New' ? ' badge--dark' : b === 'Sale' ? ' badge--accent' : '');

export default function ProductCard({ p, rank }: Props) {
  const badge = badgeOf(p);
  return (
    <article className={`prd-card${p.soldout ? ' prd-card__soldout' : ''}`}>
      <Link to={to.product(p.id)} className="prd-card__thumb" data-rank={rank}>
        {badge && <span className="prd-card__badges"><span className={badgeClass(badge)}>{badge}</span></span>}
        <img src={img(p.img, 700, 933)} alt={p.alt} width={700} height={933} loading="lazy" />
        {p.hover && <img className="is-hover" src={img(p.hover, 700, 933)} alt="" width={700} height={933} loading="lazy" />}
      </Link>
      <WishButton id={p.id} />
      <div className="prd-card__meta">
        <div className="swatches swatches--sm" role="img" aria-label={`컬러 ${p.colors.length}종: ${p.colors.map(c => c[1]).join(', ')}`}>
          {p.colors.map(c => <span key={c[1]} className="swatch" style={{ '--sw': c[0] } as React.CSSProperties} />)}
        </div>
      </div>
      <h3 className="prd-card__name"><Link to={to.product(p.id)}>{p.name}</Link></h3>
      <div className="prd-card__price">
        {p.sale ? <><span className="rate">{saleRate(p)}%</span>{won(p.sale)} <del>{won(p.price)}</del></> : won(p.price)}
      </div>
    </article>
  );
}

export const ProductGrid = ({ items, ranked }: { items: Product[]; ranked?: boolean }) => (
  <div className="prd-grid">
    {items.map((p, i) => <ProductCard key={p.id} p={p} rank={ranked ? i + 1 : undefined} />)}
  </div>
);
