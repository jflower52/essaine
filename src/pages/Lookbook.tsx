// 룩북: 2027 Spring, 룩마다 입은 상품으로 바로 이동
import { Link } from 'react-router-dom';
import { pickShown, useDemo } from '../store/demoStore';
import { img, priceOf, won } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const LOOKS: [img: string, alt: string, items: string[]][] = [
  ['1718837615361-912c983c7899', '베이지 트렌치코트를 입고 회랑에 선 모델', ['trench', 'wide']],
  ['1743764252757-6d62eaa6fefc', '샌드 베이지 재킷과 와이드 팬츠 셋업을 입은 모델', ['jacket']],
  ['1618244965061-1d27b208d6e8', '브라운 롱코트 안에 터틀넥을 입은 모델', ['longcoat', 'turtle']],
  ['1741605037041-acc44c229698', '흰 셔츠와 회색 팬츠를 입고 의자에 앉은 모델', ['poplin', 'wide']],
  ['1662459342730-6c61ef7919fb', '흰 카디건을 걸치고 바위에 앉은 모델', ['cardigan']],
  ['1621767527600-82962221c6b3', '검은 셔츠와 크림색 와이드 팬츠를 입은 모델', ['trouser']],
  ['1728507523243-625ed7c61308', '흰 니트를 입고 얼굴에 손을 댄 모델', ['cashknit']],
  ['1637248666370-70a4a603c23e', '흰 셔츠 원피스를 입고 베이지 가방을 든 모델', ['shirtdress']],
];

export default function Lookbook() {
  useTitle('2027 Spring 룩북');
  useDemo();
  return (
    <main id="main" className="lb">
      <header className="container lb__head">
        <p className="lb__season">2027 Spring Lookbook</p>
        <h1 className="t-display t-ko-head">봄의 첫 겹</h1>
        <p className="lb__lead">얇은 린넨 재킷과 코튼 트렌치, 한 겹 덜어 낸 니트. 쌀쌀한 아침과 따뜻한 오후를 한 벌로 지나는 여덟 가지 방법입니다.</p>
      </header>
      <ol className="container lb__list">
        {LOOKS.map(([src, alt, ids]) => [src, alt, pickShown(ids)] as const).map(([src, alt, items], i) => (
          <li key={src} className={`look look--${i % 4}`} id={`look-${i + 1}`}>
            <figure className="look__img"><img src={img(src, 1100, 1375)} alt={alt} width={1100} height={1375} loading={i < 2 ? 'eager' : 'lazy'} /></figure>
            <div className="look__info">
              <h2 className="look__n">Look {String(i + 1).padStart(2, '0')}</h2>
              <ul className="look__items" aria-label={`Look ${i + 1} 착용 상품`}>
                {items.map(p => <li key={p.id}><Link to={to.product(p.id)}><span>{p.name}</span><b>{p.soldout ? '품절' : won(priceOf(p))}</b></Link></li>)}
              </ul>
              {items[0] && <Link className="btn btn--text" to={to.product(items[0].id)}>이 룩 보러 가기</Link>}
            </div>
          </li>
        ))}
      </ol>
      <section className="sec lb__end" aria-labelledby="lb-end-title">
        <div className="container lb__end-in">
          <h2 className="t-h2 t-ko-head" id="lb-end-title">룩북의 옷을 지금 만나 보세요</h2>
          <Link className="btn btn--primary" to={to.list()}>전체 상품 보기</Link>
        </div>
      </section>
    </main>
  );
}
