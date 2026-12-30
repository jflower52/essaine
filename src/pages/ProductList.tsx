// 상품 목록: 분류(?cate=) · 정렬(?sort=, 상품을 보고 돌아와도 유지)
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATS, PRODUCTS } from '../data/products';
import type { Product } from '../data/types';
import ProductCard from '../components/ProductCard';
import { priceOf } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

type Filter = 'all' | 'new' | 'best' | Product['cate'];
type Sort = 'order' | 'rank' | 'low' | 'high';

const CHIPS: [Filter, string][] = [['all', '전체'], ['new', 'NEW'], ['best', 'BEST'], ...CATS.map(c => [c.slug, c.ko] as [Filter, string])];
const TITLES: Record<string, string> = { all: '전체 상품', new: '신상품', best: '베스트', ...Object.fromEntries(CATS.map(c => [c.slug, c.ko])) };

const match = (p: Product, f: Filter) => f === 'all' || (f === 'new' ? p.newIn : f === 'best' ? p.rank <= 8 : p.cate === f);
const SORT_KEY: Record<Sort, (p: Product) => number> = {
  order: p => p.order,
  rank: p => p.rank,
  low: p => priceOf(p),
  high: p => -priceOf(p),
};

export default function ProductList() {
  const [params, setParams] = useSearchParams();
  const cate = params.get('cate');
  const filter: Filter = CHIPS.some(([k]) => k === cate) ? (cate as Filter) : 'all';
  const s = params.get('sort') || '';
  const sort: Sort = Object.hasOwn(SORT_KEY, s) ? (s as Sort) : 'order';
  useTitle(TITLES[filter]);

  const shown = useMemo(() => {
    const s = filter === 'best' && sort === 'order' ? 'rank' : sort;
    return PRODUCTS.filter(p => match(p, filter)).sort((a, b) => SORT_KEY[s](a) - SORT_KEY[s](b));
  }, [filter, sort]);

  const go = (f: Filter, by: Sort) => setParams({ ...(f !== 'all' && { cate: f }), ...(by !== 'order' && { sort: by }) }, { replace: true });

  return (
    <main id="main" className="container plp">
      <nav className="crumb" aria-label="현재 위치">
        <ol><li><Link to={to.home}>홈</Link></li><li><span aria-current="page">{TITLES[filter]}</span></li></ol>
      </nav>

      <div className="plp__head">
        <h1 className="t-h2 t-ko-head">{TITLES[filter]}</h1>
        <p className="plp__count" role="status"><b>{shown.length}</b>개 상품</p>
      </div>

      <div className="plp__cates" role="group" aria-label="분류">
        {CHIPS.map(([k, t]) => (
          <button key={k} className="chip" type="button" aria-pressed={filter === k} onClick={() => go(k, sort)}>
            {t}<span>{PRODUCTS.filter(p => match(p, k)).length}</span>
          </button>
        ))}
      </div>

      <div className="plp__bar">
        <p className="t-sm t-muted">울 · 린넨 · 코튼 중심의 소재 · 5만원 이상 무료배송</p>
        <label className="plp__sort"><span className="sr-only">정렬</span>
          <select className="select" value={sort} onChange={e => go(filter, e.target.value as Sort)}>
            <option value="order">신상품순</option>
            <option value="rank">인기순</option>
            <option value="low">낮은 가격순</option>
            <option value="high">높은 가격순</option>
          </select>
        </label>
      </div>

      <h2 className="sr-only">상품 목록</h2>
      <div className="prd-grid">{shown.map(p => <ProductCard key={p.id} p={p} />)}</div>
      {!shown.length && <p className="plp__empty">이 분류에는 아직 상품이 없습니다.</p>}

      <nav className="pager" aria-label="페이지">
        <a className="pager__btn" aria-label="이전 페이지" aria-disabled="true">‹</a>
        <a className="pager__num" aria-current="page">1</a>
        <span className="sr-only">전체 상품이 한 페이지에 있습니다.</span>
        <a className="pager__btn" aria-label="다음 페이지" aria-disabled="true">›</a>
      </nav>
    </main>
  );
}

