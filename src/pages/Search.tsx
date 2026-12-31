// 상품 검색 (/search?q=&sort=): 이름 · 분류 · 색 · 소재로 찾기, 분류로 좁히기, 정렬
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATS } from '../data/products';
import type { Product } from '../data/types';
import { pickShown, useDemo } from '../store/demoStore';
import { ProductGrid } from '../components/ProductCard';
import { SearchIcon } from '../components/Icons';
import { priceOf } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const POPULAR = ['트렌치코트', '린넨', '캐시미어', '니트', '와이드', '원피스'];
const SUGGEST = ['shirtdress', 'cashknit', 'trench', 'turtle'];
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const keysOf = (p: Product) => norm([p.name, p.cateKo, p.mat, ...p.colors.map(c => c[1]), p.newIn ? '신상품 NEW' : '', p.sale ? '세일 할인 SALE' : ''].join(' '));

export default function Search() {
  const demo = useDemo();
  const [params, setParams] = useSearchParams();
  const term = (params.get('q') || '').trim();
  const [input, setInput] = useState(term);
  const [cate, setCate] = useState('all');
  const by = params.get('sort');
  const sort = by === 'low' || by === 'high' ? by : 'rank';
  const inputRef = useRef<HTMLInputElement>(null);

  // 주소가 바뀌면(인기 검색어, 뒤로 가기) 입력칸과 분류를 맞춤
  useEffect(() => { setInput(term); setCate('all'); }, [term]);

  const words = term.split(/\s+/).filter(Boolean).map(norm);
  const hit = term ? demo.products().filter(p => words.every(w => keysOf(p).includes(w))) : [];
  useTitle(!term ? '검색' : hit.length ? `‘${term}’ 검색 결과` : `‘${term}’ 검색 결과 없음`);
  // useTitle이 본문으로 포커스를 옮긴 뒤에 입력칸으로
  useEffect(() => { if (!term) inputRef.current?.focus(); }, []);

  const counts: Record<string, number> = {};
  hit.forEach(p => { counts[p.cate] = (counts[p.cate] || 0) + 1; });
  const cur = cate !== 'all' && !counts[cate] ? 'all' : cate;
  const key = (p: Product) => (sort === 'rank' ? p.rank : priceOf(p));
  const shown = hit.filter(p => cur === 'all' || p.cate === cur).sort((a, b) => (sort === 'high' ? key(b) - key(a) : key(a) - key(b)));

  // 검색어마다 기록을 남겨 뒤로 가기로 앞 검색어에 돌아감 (같은 검색어는 기록을 늘리지 않음)
  const go = (q: string) => { if (q.trim() !== term) setParams(q.trim() ? { q: q.trim() } : {}); };
  const submit = (e: FormEvent) => { e.preventDefault(); go(input); };

  return (
    <main id="main" className="container srch">
      <h1 className="sr-only">상품 검색</h1>
      <form className="srch__form" role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor="q">찾는 상품</label>
        <input ref={inputRef} className="srch__input" id="q" name="q" type="search" placeholder="상품명, 소재, 색으로 찾기" autoComplete="off" enterKeyHint="search" value={input} onChange={e => setInput(e.target.value)} />
        <button className="srch__btn" type="submit" aria-label="검색"><SearchIcon /></button>
      </form>
      <div className="srch__pop">
        <p>인기 검색어</p>
        <ol>{POPULAR.map((k, i) => <li key={k}><Link to={to.search(k)}><span>{i + 1}</span>{k}</Link></li>)}</ol>
      </div>

      {hit.length > 0 && (
        <section className="srch__result" aria-labelledby="srch-title">
          <div className="srch__head">
            <h2 className="srch__title" id="srch-title" aria-live="polite"><b>‘{term}’</b> 검색 결과 <span>{shown.length}개</span></h2>
            <label className="sr-only" htmlFor="srch-sort">정렬</label>
            <select className="select srch__sort" id="srch-sort" value={sort} onChange={e => setParams({ q: term, ...(e.target.value !== 'rank' && { sort: e.target.value }) }, { replace: true })}>
              <option value="rank">인기순</option><option value="low">낮은 가격순</option><option value="high">높은 가격순</option>
            </select>
          </div>
          <div className="srch__cates" role="group" aria-label="분류로 좁히기">
            {[['all', '전체', hit.length] as const, ...CATS.filter(c => counts[c.slug]).map(c => [c.slug, c.ko, counts[c.slug]] as const)].map(([k, t, n]) => (
              <button key={k} type="button" aria-pressed={k === cur} onClick={() => setCate(k)}>{t} <span>{n}</span></button>
            ))}
          </div>
          <ProductGrid items={shown} />
        </section>
      )}

      {term && !hit.length && (
        <section className="srch__empty" aria-labelledby="srch-empty-title">
          <h2 className="srch__title" id="srch-empty-title"><span>‘{term}’</span> 검색 결과가 없습니다</h2>
          <ul>
            <li>띄어쓰기를 바꾸거나 더 짧은 단어로 찾아 보세요. 예: 트렌치코트 → 트렌치</li>
            <li>소재(린넨, 울, 캐시미어)나 색(아이보리, 차콜)으로도 찾을 수 있습니다.</li>
          </ul>
          <div className="sec-head"><div><h3 className="t-h3 t-ko-head">이번 주 많이 본 상품</h3></div></div>
          <ProductGrid items={pickShown(SUGGEST)} />
        </section>
      )}
    </main>
  );
}
