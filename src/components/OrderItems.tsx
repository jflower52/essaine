import { Link } from 'react-router-dom';
import type { LineItem } from '../data/types';
import { byId } from '../store/demoStore';
import { img, priceOf, won } from '../lib/format';
import { to } from '../lib/routes';

export default function OrderItems({ items }: { items: LineItem[] }) {
  return (
    <ul className="ord-items">
      {items.map(i => {
        const p = byId(i.id)!;
        return (
          <li key={`${i.id}|${i.color}|${i.size}`} className="ord-item">
            <img src={img(p.img, 128, 170)} alt={p.alt} width={64} height={85} loading="lazy" />
            <div>
              <p><Link className="t-link" to={to.product(p.id)}>{p.name}</Link></p>
              <p className="ord-item__opt">{i.color} / {i.size} · {i.qty}개</p>
            </div>
            <b>{won((i.unit || priceOf(p)) * i.qty)}</b>
          </li>
        );
      })}
    </ul>
  );
}
