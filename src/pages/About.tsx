// 브랜드 소개
import { Link } from 'react-router-dom';
import { img } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const VALUES: [img: string, alt: string, n: string, label: string, h: string, p: string][] = [
  ['1687275161342-8699c61e4364', '옷걸이에 걸린 흰 코튼 케이블 니트', '01', '소재', '천연 섬유를 먼저 고릅니다', '울, 린넨, 코튼처럼 숨 쉬는 원단이 전체 소재의 80%입니다. 원단은 국내 직물 공장과 이탈리아 비엘라 지역 공장에서 들여옵니다.'],
  ['1700150624576-c6c0641e54fe', '롱코트를 입고 스툴에 한 발을 올린 모델', '02', '핏', '어깨에서 시작하는 실루엣', '패턴은 어깨 너비와 팔 길이를 기준으로 그립니다. 같은 사이즈라도 어깨가 자연스럽게 떨어지도록 샘플을 세 번 이상 고쳐 입어 봅니다.'],
  ['1633943934209-31b7f3775fee', '가지런히 접어 쌓은 베이지 니트', '03', '오래 입기', '산 뒤에도 1년을 책임집니다', '단추가 떨어지거나 밑단이 풀리면 구매 후 1년 동안 무료로 고쳐 드립니다. 바지 기장 수선도 포함입니다.'],
];
const STEPS: [string, string][] = [
  ['기획', '한 시즌에 만들 32가지를 정합니다. 지난 시즌에 가장 오래 입힌 옷부터 다시 봅니다.'],
  ['원단', '원단 견본을 손으로 만지고 세탁해 본 뒤, 줄어듦과 보풀을 확인하고 고릅니다.'],
  ['샘플', '서울 성동구의 협력 공방에서 샘플을 만들고, 체형이 다른 직원 다섯 명이 입어 봅니다.'],
  ['생산', '적게 만들고 빨리 다시 만듭니다. 한 번에 만드는 수량은 디자인마다 300벌을 넘기지 않습니다.'],
];
const PROMISES: [string, string][] = [
  ['1년 무료 수선', '단추, 밑단, 바지 기장을 구매 후 1년 동안 무료로 고쳐 드립니다.'],
  ['7일 무료 반품', '받은 날부터 7일 안에는 이유를 묻지 않고 무료로 반품받습니다.'],
  ['5만원 이상 무료배송', '오후 2시 전 결제한 주문은 그날 출고합니다.'],
];

export default function About() {
  useTitle('브랜드 소개');
  return (
    <main id="main">
      <section className="ab-hero" aria-labelledby="ab-title">
        <img className="ab-hero__img" src={img('1618244965061-1d27b208d6e8', 1800, 1200)} alt="브라운 울 코트를 입고 검은 나무 문 옆에 선 모델" width={1800} height={1200} fetchPriority="high" />
        <div className="container ab-hero__in">
          <h1 className="t-display t-ko-head" id="ab-title">꼭 필요한 것만<br />남긴 여성복</h1>
          <p>ESSAINE은 한 시즌에 32가지만 만듭니다. 덜 만들고, 오래 입는 옷을 만듭니다.</p>
        </div>
      </section>

      <section className="sec ab-intro" aria-labelledby="ab-intro-title">
        <div className="container ab-intro__grid">
          <h2 className="t-h2 t-ko-head" id="ab-intro-title">옷장을 채우는 대신,<br />옷장을 덜어 내는 브랜드</h2>
          <div className="ab-intro__txt">
            <p>에세인(ESSAINE)은 ‘에센스(essence)’에서 왔습니다. 장식과 유행을 걷어 내고 나면 남는 것, 원단과 실루엣과 바느질에 집중합니다.</p>
            <p>그래서 매일 손이 가는 재킷, 몇 해를 입어도 모양이 무너지지 않는 니트, 어떤 신발과도 어울리는 바지를 만듭니다.</p>
            <dl className="facts ab-facts">
              <div><dt>천연 소재 비율</dt><dd>80%</dd></div>
              <div><dt>한 시즌 디자인 수</dt><dd>32</dd></div>
              <div><dt>무료 수선 기간</dt><dd>1년</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="sec ab-values" aria-labelledby="ab-values-title">
        <div className="container">
          <div className="sec-head"><div><h2 className="t-h2 t-ko-head" id="ab-values-title">세 가지 기준</h2></div></div>
          <ol className="ab-values__list">
            {VALUES.map(([src, alt, n, label, h, p]) => (
              <li key={n} className="ab-value">
                <div className="ab-value__img"><img src={img(src, 800, 1000)} alt={alt} width={800} height={1000} loading="lazy" /></div>
                <p className="ab-value__n"><span>{n}</span>{label}</p>
                <h3>{h}</h3>
                <p>{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec ab-process" aria-labelledby="ab-process-title">
        <div className="container ab-process__grid">
          <div className="ab-process__img"><img src={img('1648066380643-675d30c3cd17', 900, 1200)} alt="베이지 트렌치코트를 입고 벽에 기댄 모델" width={900} height={1200} loading="lazy" /></div>
          <div className="ab-process__txt">
            <h2 className="t-h2 t-ko-head" id="ab-process-title">한 벌이 나오기까지</h2>
            <ol className="ab-steps">
              {STEPS.map(([h, p], i) => <li key={h}><span className="ab-steps__n">{String(i + 1).padStart(2, '0')}</span><div><h3>{h}</h3><p>{p}</p></div></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section className="ab-promise" aria-labelledby="ab-promise-title">
        <div className="container">
          <h2 className="t-h2 t-ko-head" id="ab-promise-title">구매한 뒤에도 지키는 약속</h2>
          <ul className="ab-promise__list">{PROMISES.map(([b, s]) => <li key={b}><b>{b}</b><span>{s}</span></li>)}</ul>
        </div>
      </section>

      <section className="sec ab-close" aria-labelledby="ab-close-title">
        <div className="container ab-close__grid">
          <div className="ab-close__img"><img src={img('1681860317538-12f5b396c1bf', 1200, 800)} alt="긴 코트를 입고 건물 앞에 선 모델" width={1200} height={800} loading="lazy" /></div>
          <div className="ab-close__txt">
            <h2 className="t-h2 t-ko-head" id="ab-close-title">2027 Spring 컬렉션</h2>
            <p>린넨 재킷과 코튼 트렌치코트를 시작으로 첫 아홉 가지를 공개했습니다.</p>
            <Link className="btn btn--primary" to={to.list('new')}>신상품 보러 가기</Link>
          </div>
        </div>
      </section>
      <div className="container"><p className="ab-note">ESSAINE은 포트폴리오용 가상 브랜드이며, 소개 내용은 예시입니다.</p></div>
    </main>
  );
}
