// 메인: 히어로 · 카테고리 · 신상품 · 에디토리얼 · 베스트 · 브랜드 스토리 · 저널 · 뉴스레터
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CATS } from '../data/products';
import { byId } from '../store/demoStore';
import { ProductGrid } from '../components/ProductCard';
import { img, RE } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const HERO = '1770644935636-7105430e2e52';
const NEW_IN = ['trench', 'crew', 'linendress', 'jacket', 'blouse', 'cable', 'poplin', 'knitset'].map(id => byId(id)!);
const BEST = ['shirtdress', 'cashknit', 'trench', 'turtle'].map(id => byId(id)!);
const HOME_CATS = [
  { slug: 'outer', img: '1681860317538-12f5b396c1bf', alt: '긴 코트를 입고 건물 앞에 선 모델' },
  { slug: 'knit', img: '1587999882859-34b3f313df77', alt: '흰 니트를 입고 들판에 앉은 모델' },
  { slug: 'top', img: '1585487000178-a6147ccb40ad', alt: '검은 셔츠를 입은 모델' },
  { slug: 'dress', img: '1572853566605-af9816b0a77a', alt: '흰 원피스를 입고 소파에 앉은 모델' },
].map(c => ({ ...c, ...CATS.find(x => x.slug === c.slug)! }));
const JOURNAL = [
  { img: '1573545289441-827c028f7a3b', tag: 'Styling', title: '코트 한 벌로 세 가지 출근룩 만들기' },
  { img: '1565101129934-0da84e9fd368', tag: 'Care', title: '울 코트를 오래 입는 보관법 다섯 가지' },
  { img: '1700150624576-c6c0641e54fe', tag: 'Fit guide', title: '어깨 너비로 고르는 재킷 사이즈' },
];

/** 뉴스레터: 데모용 형식 확인 */
function Newsletter() {
  const [mail, setMail] = useState('');
  const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setState(RE.mail.test(mail.trim()) ? 'ok' : 'err');
  };
  return (
    <div className={`news field${state === 'err' ? ' is-error' : ''}`}>
      <form noValidate onSubmit={submit}>
        <label htmlFor="news-mail">신상품 소식을 메일로 받기</label>
        <input className="input" id="news-mail" type="email" placeholder="이메일 주소" autoComplete="email" aria-describedby="news-msg" aria-invalid={state === 'err'} value={mail} onChange={e => setMail(e.target.value)} />
        <button className="btn btn--primary" type="submit">구독하기</button>
        <span className="field__msg" id="news-msg" role="status" style={state === 'ok' ? { color: 'var(--c-success)' } : undefined}>
          {state === 'ok' ? '구독 신청을 받았습니다. 메일함을 확인해 주세요.' : state === 'err' ? '이메일 주소를 다시 확인해 주세요.' : '구독하면 첫 구매 10% 쿠폰을 보내 드립니다.'}
        </span>
      </form>
    </div>
  );
}

export default function Home() {
  useTitle(null);
  return (
    <main id="main">
      <section className="hero" aria-labelledby="hero-title">
        <img className="hero__img" src={img(HERO, 1920)} srcSet={`${img(HERO, 900)} 900w, ${img(HERO, 1400)} 1400w, ${img(HERO, 1920)} 1920w`} sizes="100vw" alt="베이지 울 코트를 입고 물가에 선 모델" fetchPriority="high" />
        <div className="container hero__in">
          <span className="t-label">2027 Spring Collection</span>
          <h1 className="t-display" id="hero-title">Only what is essential.</h1>
          <p>울과 린넨, 단정한 실루엣. 꼭 필요한 옷만 남긴 에세인의 봄 컬렉션 32점.</p>
          <div className="hero__cta">
            <Link className="btn btn--paper" to={to.list('new')}>신상품 보기</Link>
            <Link className="btn btn--ghost" to={to.lookbook}>룩북 보기</Link>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="cat-title">
        <div className="container">
          <div className="sec-head"><div><h2 className="t-h2 t-ko-head" id="cat-title">카테고리별 쇼핑</h2></div></div>
          <div className="cats">
            {HOME_CATS.map(c => (
              <Link key={c.slug} className="cat" to={to.list(c.slug)}>
                <div className="cat__img"><img src={img(c.img, 600, 750)} alt={c.alt} width={600} height={750} loading="lazy" /></div>
                <div className="cat__name"><b>{c.ko}</b><span>{c.en}</span></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sec--tight" aria-labelledby="new-title">
        <div className="container">
          <div className="sec-head">
            <div><h2 className="t-h2 t-ko-head" id="new-title">이번 주 신상품</h2><p>매주 목요일 오전 10시에 새 상품이 올라옵니다.</p></div>
            <Link className="btn btn--text" to={to.list('new')}>신상품 전체 보기</Link>
          </div>
          <ProductGrid items={NEW_IN} />
        </div>
      </section>

      <section className="sec" aria-labelledby="edit-title">
        <div className="container edit">
          <Link className="edit__img" to={to.lookbook}><img src={img('1759229874709-a8d0de083b91', 1100, 825)} alt="오트밀색 니트 셋업을 입고 창밖을 보는 모델" width={1100} height={825} loading="lazy" /></Link>
          <div className="edit__txt">
            <h2 className="t-h1" id="edit-title">Soft Oatmeal</h2>
            <p className="ko">오트밀 니트 셋업으로 완성하는 집과 밖의 경계</p>
            <p>울 70%, 캐시미어 10%를 섞은 부드러운 니트를 위아래 같은 톤으로 맞췄습니다. 따로 입어도, 함께 입어도 단정합니다.</p>
            <ul className="edit__list">
              <li><Link to={to.product('crew')}><b>울 블렌드 크루넥 니트</b><span>159,000원</span></Link></li>
              <li><Link to={to.product('wide')}><b>와이드 울 슬랙스</b><span>129,000원</span></Link></li>
            </ul>
            <Link className="btn btn--primary" to={to.lookbook}>룩북 전체 보기</Link>
          </div>
        </div>
      </section>

      <section className="sec sec--tight best" aria-labelledby="best-title">
        <div className="container">
          <div className="sec-head">
            <div><h2 className="t-h2 t-ko-head" id="best-title">지금 가장 많이 찾는 옷</h2><p>최근 30일 판매량 기준</p></div>
            <Link className="btn btn--text" to={to.list('best')}>베스트 전체 보기</Link>
          </div>
          <ProductGrid items={BEST} ranked />
        </div>
      </section>

      <section className="sec story" aria-labelledby="story-title">
        <div className="container story__grid">
          <div className="story__img story__img--a"><img src={img('1633943934209-31b7f3775fee', 800, 1000)} alt="가지런히 접어 쌓은 베이지 니트" width={800} height={1000} loading="lazy" /></div>
          <div className="story__img story__img--b"><img src={img('1601379327928-bedfaf9da2d0', 640, 853)} alt="회색 니트 스웨터를 겹쳐 쌓은 모습" width={640} height={853} loading="lazy" /></div>
          <div className="story__txt">
            <h2 className="t-h2 t-ko-head" id="story-title">한 벌을 오래 입도록</h2>
            <p>유행보다 원단과 바느질에 먼저 돈을 씁니다. 그래서 에세인은 한 시즌에 32가지만 만듭니다.</p>
            <ul className="facts">
              <li><b>80%</b><span>울·린넨·코튼 같은 천연 소재 비율</span></li>
              <li><b>32</b><span>한 시즌에 내놓는 디자인 수</span></li>
              <li><b>1년</b><span>구매 후 단추·밑단 무료 수선</span></li>
            </ul>
            <Link className="btn btn--line" to={to.about}>브랜드 이야기 읽기</Link>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="journal-title">
        <div className="container">
          <div className="sec-head">
            <div><h2 className="t-h2 t-ko-head" id="journal-title">입는 법, 고르는 법</h2></div>
            <Link className="btn btn--text" to={to.board('notice')}>저널 전체 보기</Link>
          </div>
          <div className="journal">
            {JOURNAL.map(p => (
              <Link key={p.title} className="post" to={to.post('n5')}>
                <div className="post__img"><img src={img(p.img, 800, 600)} alt="" width={800} height={600} loading="lazy" /></div>
                <span className="t-label">{p.tag}</span>
                <h3>{p.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="service" aria-label="쇼핑 안내">
        <div className="container service__grid">
          <div className="service__item"><b>5만원 이상 무료배송</b><span>오후 2시 전 결제 시 당일 출고</span></div>
          <div className="service__item"><b>7일 무료 반품</b><span>받은 날부터 7일 안에 신청</span></div>
          <div className="service__item"><b>1년 무료 수선</b><span>단추·밑단·뜯어짐 수선</span></div>
          <Newsletter />
        </div>
      </section>
    </main>
  );
}
