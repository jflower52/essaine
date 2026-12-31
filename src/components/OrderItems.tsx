import type { LineItem } from '../data/types';
import { byId } from '../store/demoStore';
import { img, priceOf, won } from '../lib/format';
import ProductLink from './ProductLink';

export default function OrderItems({ items }: { items: LineItem[] }) {
  return (
    <ul className="ord-items">
      {items.map(i => {
        const p = byId(i.id)!;
        return (
          <li key={`${i.id}|${i.color}|${i.size}`} className="ord-item">
            <img src={img(p.img, 128, 170)} alt={p.alt} width={64} height={85} loading="lazy" />
            <div>
              <p><ProductLink p={p} className="t-link">{p.name}</ProductLink></p>
              <p className="ord-item__opt">{i.color} / {i.size} · {i.qty}개</p>
            </div>
            <b>{won((i.unit || priceOf(p)) * i.qty)}</b>
          </li>
        );
      })}
    </ul>
  );
}
