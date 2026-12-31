// 상품 상세 (/products/:id): 사진 · 옵션 담기 · 장바구니/바로 구매 · 상세 · 사이즈 · 후기 · 문의 · 추천
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, TouchEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { isSizeOut, JACKET, SEED_REVIEWS, SIZES } from '../data/products';
import { SEED_QNA } from '../data/board';
import { qnaRows, reviewRows } from '../data/boardPosts';
import type { CateSlug, Product } from '../data/types';
import { byId, pickShown, useDemo, FREE_SHIP, SHIP_FEE } from '../store/demoStore';
import { toast } from '../store/toast';
import ProductCard, { badgeClass, badgeOf } from '../components/ProductCard';
import WishButton from '../components/WishButton';
import QtyInput from '../components/QtyInput';
import { ChevIcon, LockIcon, Stars } from '../components/Icons';
import { clamp, dot, img, priceOf, saleRate, SHOT_SIZES, shotSet, won } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';
import NotFound from './NotFound';

type SizeTable = [heads: string[], rows: (string | number)[][]];
const TABLES: Record<string, SizeTable> = {
  default: [['어깨', '가슴', '소매', '총장'], [['S', 48, 58, 55, 72], ['M', 50, 60.5, 56, 74], ['L', 52, 63, 57, 76], ['XL', 54, 65.5, 58, 78]]],
  bottom: [['허리', '엉덩이', '허벅지', '밑단', '총장'], [['S', 33, 47, 30, 23, 100], ['M', 35, 49, 31, 24, 101], ['L', 37, 51, 32, 25, 102], ['XL', 39, 53, 33, 26, 103]]],
  dress: [['어깨', '가슴', '허리', '총장'], [['S', 37, 46, 40, 118], ['M', 38.5, 48.5, 42.5, 119], ['L', 40, 51, 45, 120], ['XL', 41.5, 53.5, 47.5, 121]]],
};

const HAND_WASH = '30도 이하 물에 단독 손세탁 · 다림질은 천을 대고 중간 온도로';
const DRY_CLEAN = '드라이클리닝 권장 · 다림질은 천을 대고 중간 온도로';
const CARE: Record<CateSlug, string> = {
  outer: DRY_CLEAN, bottom: DRY_CLEAN, top: HAND_WASH, dress: HAND_WASH,
  knit: '30도 이하 물에 울 전용 세제로 손세탁 · 비틀어 짜지 말고 접어서 보관',
};

export default function ProductDetailPage() {
  useDemo();
  const { id } = useParams();
  const p = byId(id);
  if (!p || p.hidden) return <NotFound what="상품" />;
  return <ProductDetail key={p.id} p={p} />;
}

// =============== 사진 ===============
function Gallery({ shots }: { shots: [string, string][] }) {
  const [cur, setCur] = useState(0);
  const [swap, setSwap] = useState(false);
  const [shown, setShown] = useState(0);
  const x0 = useRef<number | null>(null);
  const want = useRef(0); // 마지막에 고른 사진: 늦게 도착한 앞 사진이 덮어쓰지 않게

  const show = (i: number) => {
    if (i === cur) return;
    setCur(i);
    want.current = i;
    setSwap(true);
    const im = new Image();
    im.onload = () => { if (want.current !== i) return; setShown(i); setSwap(false); };
    im.sizes = SHOT_SIZES;
    im.srcset = shotSet(shots[i][0]) ?? '';
    im.src = img(shots[i][0], 1000, 1333);
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (x0.current === null || shots.length < 2) return;
    const dx = e.changedTouches[0].clientX - x0.current;
    x0.current = null;
    if (Math.abs(dx) >= 40) show((cur + (dx < 0 ? 1 : -1) + shots.length) % shots.length);
  };

  return (
    <div className="gallery" role="group" aria-label="상품 사진">
      <div className="gallery__main" onTouchStart={e => { x0.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
        <img className={swap ? 'is-swap' : ''} sizes={SHOT_SIZES} srcSet={shotSet(shots[shown][0])} src={img(shots[shown][0], 1000, 1333)} fetchPriority="high" alt={shots[shown][1]} width={1000} height={1333} />
        <span className="gallery__count" aria-hidden="true"><b>{cur + 1}</b> / {shots.length}</span>
      </div>
      {shots.length > 1 && (
        <div className="gallery__thumbs">
          {shots.map(([sid], i) => (
            <button key={sid} type="button" className="gallery__thumb" aria-pressed={i === cur} aria-label={`사진 ${i + 1} 보기`} onClick={() => show(i)}>
              <img src={img(sid, 200, 267)} alt="" width={200} height={267} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// =============== 옵션 · 담기 ===============
function OptionForm({ p, actionsRef }: { p: Product; actionsRef: React.RefObject<HTMLDivElement | null> }) {
  const demo = useDemo();
  const navigate = useNavigate();
  const unit = priceOf(p);
  const [color, setColor] = useState(p.colors[0][1]);
  const [picked, setPicked] = useState<[key: string, qty: number][]>([]);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean }>(p.soldout ? { text: '모두 판매된 상품입니다. 다음 시즌 재입고 소식은 공지사항에서 알려 드립니다.' } : { text: '' });
  const isOut = (s: string) => isSizeOut(p, s);
  const n = picked.reduce((s, [, q]) => s + q, 0);

  const add = (size: string) => {
    const key = `${color}/${size}`;
    setPicked(list => (list.some(([k]) => k === key) ? list.map(([k, q]) => [k, k === key ? Math.min(9, q + 1) : q]) : [...list, [key, 1]]));
    setMsg({ text: '' });
  };
  const setQty = (key: string, q: number) => setPicked(list => list.map(([k, v]) => [k, k === key ? clamp(q || 1, 1, 9) : v]));

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (p.soldout) return;
    if (!picked.length) { setMsg({ text: '사이즈를 먼저 선택해 주세요.' }); return; }
    const items = picked.map(([key, qty]) => { const [c, size] = key.split('/'); return { id: p.id, color: c, size, qty }; });
    const act = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (act === 'buy') {
      demo.setCheckout(items, 'buy');
      navigate(to.order);
      return;
    }
    const text = demo.cartAdd(items) ? '한 옵션은 9개까지 담을 수 있어 9개로 맞췄습니다.' : '장바구니에 담았습니다.';
    setPicked([]);
    setMsg({ text, ok: true });
    toast(text, to.cart, '장바구니 보기');
  };

  return (
    <form className="opt" noValidate onSubmit={submit}>
      <fieldset className="opt__group">
        <legend>컬러 <span>{color}</span></legend>
        <div className="swatches">
          {p.colors.map(([hex, name]) => (
            <label key={name} className={`swatch${name === color ? ' is-active' : ''}`} style={{ '--sw': hex } as React.CSSProperties}>
              <input className="sr-only" type="radio" name="color" value={name} checked={name === color} onChange={() => setColor(name)} aria-label={name} />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="opt__group">
        <legend>사이즈</legend>
        <div className="chips">
          {SIZES.map(([s, k]) => (
            <button key={s} className={`chip${isOut(s) ? ' is-soldout' : ''}`} type="button" disabled={isOut(s)} aria-label={isOut(s) ? `${s} 품절` : `${s}, 한국 사이즈 ${k}`} onClick={() => add(s)}>{s}</button>
          ))}
        </div>
        <p className="opt__hint">컬러와 사이즈를 고르면 아래에 담깁니다. <a className="t-link" href="#size">사이즈 표 보기</a></p>
      </fieldset>

      <ul className="opt__picked" aria-live="polite">
        {picked.map(([key, q]) => (
          <li key={key} className="picked">
            <span>{key.replace('/', ' / ')}</span>
            <div className="qty">
              <button type="button" aria-label={`${key} 수량 줄이기`} onClick={() => setQty(key, q - 1)}>−</button>
              <QtyInput value={q} label={`${key} 수량`} onChange={n => setQty(key, n)} />
              <button type="button" aria-label={`${key} 수량 늘리기`} onClick={() => setQty(key, q + 1)}>+</button>
            </div>
            <span className="picked__price">{won(unit * q)}</span>
            <button type="button" className="picked__del" aria-label={`${key} 옵션 삭제`} onClick={() => setPicked(list => list.filter(([k]) => k !== key))}>×</button>
          </li>
        ))}
      </ul>

      <div className="opt__total">
        <span>총 상품금액</span>
        <span><b>{won(unit * n)}</b> <small>({n}개)</small></span>
      </div>
      <p className={`opt__msg${msg.ok ? ' is-ok' : ''}`} role="alert">{msg.text}</p>

      <div className="opt__actions" ref={actionsRef}>
        <button className="btn btn--primary" type="submit" value="buy" disabled={p.soldout}>바로 구매하기</button>
        <button className="btn btn--line" type="submit" value="cart" disabled={p.soldout}>장바구니 담기</button>
        <WishButton id={p.id} className="opt__wish prd-card__wish" />
      </div>
    </form>
  );
}

// =============== 상세 페이지 ===============
function ProductDetail({ p }: { p: Product }) {
  const demo = useDemo();
  useTitle(p.name);
  const isJ = p.id === 'jacket';
  const unit = priceOf(p);
  const rate = demo.earnRate();
  const badge = badgeOf(p);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [barOn, setBarOn] = useState(false);
  const [tab, setTab] = useState('');

  // 관리자가 대표 사진을 바꾸면 준비된 사진 4장 대신 새 사진을 씀
  const isJShots = isJ && p.img === JACKET.gallery[0][0];
  const shots: [string, string][] = isJShots ? JACKET.gallery : [[p.img, p.alt], ...(p.hover ? [[p.hover, `${p.name}을 입은 다른 모습`] as [string, string]] : [])];
  const storyImg: [string, string] = isJShots ? JACKET.gallery[2] : [p.hover || p.img, p.alt];

  // ---- 후기: 이 브라우저에서 쓴 후기 + 예시 후기 ----
  const userRv = demo.posts('review').filter(r => r.pid === p.id);
  const seedRv = isJ ? JACKET.reviews : SEED_REVIEWS.filter(r => r.p === p.id);
  const reviews = reviewRows(userRv, seedRv);
  const rvCount = (isJ ? JACKET.count : seedRv.length) + userRv.length;
  const rvSum = (isJ ? JACKET.score * JACKET.count : seedRv.reduce((s, r) => s + r.st, 0)) + userRv.reduce((s, r) => s + r.rating, 0);
  const score = rvCount ? rvSum / rvCount : 0;

  // ---- 상품 문의 ----
  const qnas = qnaRows(demo.posts('qna').filter(q => q.pid === p.id), SEED_QNA.filter(q => q.p === p.id), demo.answers());

  // ---- 함께 입기 좋은 옷 ----
  const related = isJ
    ? pickShown(['trouser', 'poplin', 'crew', 'cardigan'])
    : demo.products().filter(x => x.id !== p.id && !x.soldout).sort((a, b) => Number(a.cate === p.cate) - Number(b.cate === p.cate) || a.rank - b.rank).slice(0, 4);

  const [heads, rows] = TABLES[p.cate] || TABLES.default;

  // 하단 구매 바: 구매 버튼이 화면 위로 지나갔을 때만
  useEffect(() => {
    const el = actionsRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([en]) => setBarOn(!en.isIntersecting && en.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 상세 탭: 지금 보는 구역 표시
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(ens => ens.forEach(en => { if (en.isIntersecting) setTab(en.target.id); }), { rootMargin: '-40% 0px -55% 0px' });
    ['story', 'size', 'reviews', 'qna'].forEach(sid => { const s = document.getElementById(sid); if (s) io.observe(s); });
    return () => io.disconnect();
  }, []);

  const tabLink = (sid: string, label: React.ReactNode) => <a href={`#${sid}`} className={tab === sid ? 'is-on' : ''}>{label}</a>;

  return (
    <>
      <main id="main">
        <div className="container">
          <nav className="crumb" aria-label="현재 위치">
            <ol><li><Link to={to.home}>홈</Link></li><li><Link to={to.list(p.cate)}>{p.cateKo}</Link></li><li><span aria-current="page">{p.name}</span></li></ol>
          </nav>
        </div>

        <div className="container pdp">
          <Gallery shots={shots} />

          <div className="buy" id="buy">
            <div className="buy__sticky">
              {badge && <span className={badgeClass(badge)}>{badge}</span>}
              <h1 className="buy__name">{p.name}</h1>
              <p className="buy__price">
                {p.sale ? <><span className="rate">{saleRate(p)}%</span><b>{won(p.sale)}</b> <del>{won(p.price)}</del></> : <b>{won(p.price)}</b>}
              </p>
              <a className="buy__review" href="#reviews">
                {rvCount ? <><Stars n={Math.round(score)} /><span>{score.toFixed(1)} · 후기 {rvCount}개</span></> : <span>첫 후기를 남겨 주세요</span>}
              </a>

              <dl className="buy__info">
                <dt>적립금</dt><dd>{won(Math.floor((unit * rate) / 100))} ({rate}%{demo.user() ? '' : ', 회원 구매 시'})</dd>
                <dt>배송</dt><dd>{unit >= FREE_SHIP ? '무료배송' : `배송비 ${won(SHIP_FEE)}(${won(FREE_SHIP)} 이상 무료)`} · 평일 오후 2시 전 결제 시 당일 출고</dd>
              </dl>

              <OptionForm p={p} actionsRef={actionsRef} />

              <div className="acc">
                <details open>
                  <summary>소재와 관리 <ChevIcon /></summary>
                  <dl className="spec">
                    <dt>소재</dt><dd>{p.mat}</dd>
                    <dt>두께·비침</dt><dd>보통 · 비침 없음 · 신축성 {p.cate === 'knit' ? '있음' : '없음'}</dd>
                    <dt>관리</dt><dd>{CARE[p.cate]}</dd>
                    <dt>제조</dt><dd>대한민국 · 2026년 {p.newIn ? 11 : 6}월</dd>
                  </dl>
                </details>
                <details>
                  <summary>배송·교환·반품 <ChevIcon /></summary>
                  <p>5만원 이상 무료배송, 평일 오후 2시 전 결제 시 당일 출고합니다. 받은 날부터 7일 안에 마이페이지나 비회원 주문 조회에서 무료 반품을 신청할 수 있습니다. 착용 흔적이 있거나 택을 뗀 상품, 구매를 확정하거나 후기를 쓴 주문은 교환·반품이 어렵습니다. 사이즈나 색상 교환은 상품 Q&A에 남겨 주세요.</p>
                </details>
              </div>
            </div>
          </div>
        </div>

        <nav className="pdp-tabs" aria-label="상품 상세 메뉴">
          <div className="container">
            {tabLink('story', '상세정보')}{tabLink('size', '사이즈')}{tabLink('reviews', <>후기 <span>{rvCount}</span></>)}{tabLink('qna', <>Q&amp;A <span>{qnas.length}</span></>)}
          </div>
        </nav>

        <section className="sec pdp-story" id="story" aria-labelledby="story-title">
          <div className="container pdp-story__in">
            <div className="pdp-story__txt">
              <h2 className="t-h2 t-ko-head" id="story-title">{p.h}</h2>
              <p>{p.copy}</p>
              {isJ && (
                <ul className="points">
                  <li><b>드롭 숄더</b><span>어깨선을 3cm 내려 자연스럽게 떨어지는 실루엣</span></li>
                  <li><b>숨은 단추</b><span>앞판 단추를 덮개 안에 숨겨 정면이 깔끔합니다</span></li>
                  <li><b>같은 원단 팬츠</b><span>와이드 팬츠와 맞춰 입으면 셋업이 됩니다</span></li>
                </ul>
              )}
            </div>
            <div className="pdp-story__img"><img src={img(storyImg[0], 900, 1200)} alt={storyImg[1]} width={900} height={1200} loading="lazy" /></div>
          </div>
        </section>

        <section className="sec sec--tight pdp-size" id="size" aria-labelledby="size-title">
          <div className="container">
            <h2 className="t-h2 t-ko-head" id="size-title">사이즈</h2>
            <p className="t-muted">단위 cm · 재는 방법에 따라 1~2cm 차이가 날 수 있습니다. 모델 170cm, M 착용.</p>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="사이즈 표">
              <table className="size-table">
                <thead><tr><th scope="col">사이즈</th>{heads.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                <tbody>{rows.map(([s, ...v]) => <tr key={s}><th scope="row">{s}</th>{v.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="sec sec--tight" id="reviews" aria-labelledby="review-title">
          <div className="container">
            <div className="sec-head">
              <div><h2 className="t-h2 t-ko-head" id="review-title">구매 후기 <span className="t-muted">{rvCount}</span></h2></div>
              <Link className="btn btn--line btn--sm" to={to.write('review', { pid: p.id })}>후기 쓰기</Link>
            </div>
            {rvCount > 0 && (
              <div className="rv-sum">
                <div className="rv-sum__score"><b>{score.toFixed(1)}</b><Stars n={Math.round(score)} /><span className="t-sm t-muted">후기 {rvCount}개 평균</span></div>
                {isJ && (
                  <dl className="rv-sum__fit">
                    <dt>사이즈</dt><dd><span className="meter"><span style={{ width: '79%' }} /></span>정사이즈 79%</dd>
                    <dt>색상</dt><dd><span className="meter"><span style={{ width: '88%' }} /></span>화면과 같아요 88%</dd>
                  </dl>
                )}
              </div>
            )}
            <ul className="rv-list">
              {reviews.length ? reviews.map(r => (
                <li key={r.key} className="rv">
                  <div className="rv__meta"><Stars n={r.st} /><span>{r.w}</span><span>{dot(r.d)}</span></div>
                  {(r.o || r.b) && <p className="rv__opt">{[r.o, r.b].filter(Boolean).join(' · ')}</p>}
                  <p className="rv__text">{r.title && <><b>{r.title}</b>{' '}</>}{r.t}</p>
                  {r.img && <img className="rv__img" src={img(r.img, 240, 240)} alt="구매자가 올린 착용 사진" width={120} height={120} loading="lazy" />}
                  {r.photos.map((src, i) => <img key={i} className="rv__img" src={src} alt="구매자가 올린 사진" width={120} height={120} />)}
                </li>
              )) : <li className="rv rv--empty">아직 후기가 없습니다. 이 상품을 입어 보셨다면 첫 후기를 남겨 주세요.</li>}
            </ul>
            <p className="rv-note">포트폴리오용 예시 후기입니다.</p>
          </div>
        </section>

        <section className="sec sec--tight" id="qna" aria-labelledby="qna-title">
          <div className="container">
            <div className="sec-head">
              <div><h2 className="t-h2 t-ko-head" id="qna-title">상품 문의 <span className="t-muted">{qnas.length}</span></h2></div>
              <Link className="btn btn--line btn--sm" to={to.write('qna', { pid: p.id })}>문의하기</Link>
            </div>
            {qnas.length ? (
              <div className="table-wrap" tabIndex={0} role="region" aria-label="상품 문의 목록">
                <table className="qna-table">
                  <thead><tr><th scope="col">분류</th><th scope="col">제목</th><th scope="col">작성자</th><th scope="col">작성일</th><th scope="col">상태</th></tr></thead>
                  <tbody>
                    {qnas.map(q => (
                      <tr key={q.id}>
                        <td>{q.c}</td>
                        <td className="qna-table__t"><Link to={to.post(q.id)}>{q.s && <LockIcon />}<span>{q.t}</span></Link></td>
                        <td>{q.w}</td><td>{dot(q.d)}</td>
                        <td><span className={`state${q.done ? ' is-done' : ''}`}>{q.done ? '답변 완료' : '답변 대기'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="bd__empty">아직 문의가 없습니다. 궁금한 점을 남겨 주세요.</p>}
          </div>
        </section>

        <section className="sec sec--tight related" aria-labelledby="rel-title">
          <div className="container">
            <div className="sec-head"><div><h2 className="t-h2 t-ko-head" id="rel-title">함께 입기 좋은 옷</h2></div></div>
            <div className="prd-grid">{related.map(x => <ProductCard key={x.id} p={x} />)}</div>
          </div>
        </section>
      </main>

      <div className={`buybar${barOn ? ' is-on' : ''}`}>
        <WishButton id={p.id} className="icon-btn prd-card__wish" />
        <a className="btn btn--primary" href="#buy">{p.soldout ? '품절된 상품입니다' : '옵션 선택하고 구매하기'}</a>
      </div>
    </>
  );
}
