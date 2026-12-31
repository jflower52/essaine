// 관리자 · 상품 관리 (/admin/products, ?edit=상품 id 또는 new): 목록 · 등록 · 수정 · 품절 · 숨김
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CATS, PRODUCTS } from '../data/products';
import type { CateSlug, Color, Product } from '../data/types';
import { byId, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import Field from '../components/Field';
import { digits, img, priceOf, won } from '../lib/format';
import { to } from '../lib/routes';
import { shrink } from '../lib/shrink';
import { focusFirst, useForm } from '../lib/useForm';

/** 고를 수 있는 컬러: 기본 상품에 쓰인 색 */
const PALETTE: Color[] = [...new Map(PRODUCTS.flatMap(p => p.colors).map(c => [c[1], c])).values()];
type Status = 'on' | 'soldout' | 'hidden';
const STATUS: Record<Status, string> = { on: '판매 중', soldout: '품절', hidden: '숨김' };
const statusOf = (p: Product): Status => (p.hidden ? 'hidden' : p.soldout ? 'soldout' : 'on');

export default function AdminProducts() {
  const demo = useDemo();
  const [params] = useSearchParams();
  const edit = params.get('edit');
  const cur = byId(edit);
  if (edit === 'new' || cur) return <ProductForm key={edit} cur={cur} />;
  const list = demo.allProducts();
  return (
    <section className="my-sec" aria-label="상품 목록">
      <div className="bd__bar">
        <p className="t-sm t-muted">전체 <b>{list.length}</b>개</p>
        <Link className="btn btn--primary btn--sm" to="?edit=new">상품 등록</Link>
      </div>
      <ul className="orders">
        {list.map(p => (
          <li key={p.id} className="order adm-prd">
            <img src={img(p.img, 120, 160)} alt="" width={60} height={80} loading="lazy" />
            <div className="order__info">
              <b>{p.name}</b>
              <p className="t-sm t-muted">{p.cateKo} · {p.colors.map(c => c[1]).join(', ')}</p>
              <p className="t-sm">{won(priceOf(p))}{p.sale ? <> <del className="t-muted">{won(p.price)}</del></> : null}</p>
            </div>
            <span className={`state${p.hidden || p.soldout ? '' : ' is-done'}`}>{STATUS[statusOf(p)]}</span>
            <Link className="btn btn--line btn--sm" to={`?edit=${p.id}`} aria-label={`${p.name} 수정`}>수정</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductForm({ cur }: { cur?: Product }) {
  const demo = useDemo();
  const navigate = useNavigate();
  const [cate, setCate] = useState<CateSlug>(cur?.cate ?? 'outer');
  const [colors, setColors] = useState<string[]>(cur?.colors.map(c => c[1]) ?? []);
  const [status, setStatus] = useState<Status>(cur ? statusOf(cur) : 'on');
  const [newIn, setNewIn] = useState(cur?.newIn ?? true);
  const [photo, setPhoto] = useState(cur?.img ?? '');
  const [tried, setTried] = useState(false);
  const [photoErr, setPhotoErr] = useState('');
  const [done, setDone] = useState('');
  const f = useForm({
    'p-name': cur?.name ?? '', 'p-price': cur ? String(cur.price) : '', 'p-sale': cur?.sale ? String(cur.sale) : '',
    'p-mat': cur?.mat ?? '', 'p-h': cur?.h ?? '', 'p-copy': cur?.copy ?? '',
  }, {
    'p-name': v => (v.length < 2 ? '상품명을 2자 이상 입력해 주세요.' : ''),
    'p-price': v => (+v < 1000 ? '가격을 1,000원 이상으로 입력해 주세요.' : ''),
    'p-sale': (v, all) => (!v ? '' : +v < 1000 || +v >= +all['p-price'] ? '할인가는 1,000원 이상, 정가보다 낮아야 합니다.' : ''),
    'p-mat': v => (v ? '' : '소재를 입력해 주세요.'),
    'p-copy': v => (v.length < 10 ? '상세 설명을 10자 이상 입력해 주세요.' : ''),
  });
  const v = f.values;
  const price = (x: string) => digits(x, 8);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const src = await shrink(file, 900);
    setPhotoErr(src ? '' : '이 파일은 사진으로 읽을 수 없습니다. JPG나 PNG를 골라 주세요.');
    if (src) setPhoto(src);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const bad: string[] = f.validate();
    if (!photo) bad.push('p-photo');
    if (!colors.length) bad.push('p-color-0');
    if (bad.length) { setDone(`입력 내용을 확인해 주세요. ${bad.length}곳을 고쳐야 합니다.`); focusFirst(bad); return; }
    // 0을 빠뜨린 값으로 팔리지 않게: 정가나 지금 판매가의 절반보다 싸면 한 번 더 물음
    const sell = +v['p-sale'] || +v['p-price'];
    if (sell < Math.max(+v['p-price'], cur ? priceOf(cur) : 0) / 2 && !window.confirm(`판매가가 ${won(sell)}으로, 절반보다 더 내려갑니다. 이대로 저장할까요?`)) return;
    const name = v['p-name'].trim();
    const p: Product = {
      ...(cur ?? { id: 'p' + Date.now().toString(36), rank: 999, order: Math.min(...demo.allProducts().map(x => x.order)) - 1 }),
      name, cate, cateKo: CATS.find(c => c.slug === cate)!.ko,
      img: photo,
      // 대표 사진을 바꾸면 옛 사진과 설명은 맞지 않으므로 뺌
      hover: cur && photo === cur.img ? cur.hover : '',
      alt: cur && photo === cur.img ? cur.alt : `${name} 상품 사진`,
      price: +v['p-price'], sale: +v['p-sale'], newIn,
      soldout: status === 'soldout', hidden: status === 'hidden',
      colors: [...(cur?.colors ?? []), ...PALETTE.filter(c => !cur?.colors.some(x => x[1] === c[1]))].filter(c => colors.includes(c[1])),
      mat: v['p-mat'].trim(), h: v['p-h'].trim() || name, copy: v['p-copy'].trim(),
    };
    try {
      if (!demo.saveProduct(p)) return;
    } catch {
      setDone('저장 공간이 부족합니다. 사진을 올린 상품이나 글을 줄인 뒤 다시 저장해 주세요.');
      return;
    }
    if (p.hidden) toast('상품을 저장했습니다. 숨긴 상품은 쇼핑몰에 보이지 않습니다.');
    else toast(cur ? '상품을 수정했습니다.' : '상품을 등록했습니다.', to.product(p.id), '상품 보기');
    navigate(to.admin('products'));
  };

  const noPhoto = photoErr || (tried && !photo ? '대표 사진을 골라 주세요.' : '');
  const noColor = tried && !colors.length ? '컬러를 하나 이상 골라 주세요.' : '';
  const copyErr = f.error('p-copy');
  return (
    <form className="mform adm-form" noValidate onSubmit={submit} aria-label={cur ? '상품 수정' : '상품 등록'}>
      <h2 className="my-sec__title">{cur ? '상품 수정' : '상품 등록'}</h2>
      <div className={`field${noPhoto ? ' is-error' : ''}`}>
        <label className="field__label" htmlFor="p-photo">대표 사진<span className="req" aria-hidden="true">*</span></label>
        {photo && <img className="adm-photo" src={img(photo, 240, 320)} alt="지금 고른 대표 사진" width={120} height={160} />}
        <input className="wform__file" id="p-photo" type="file" accept="image/*" aria-describedby="p-photo-msg" aria-invalid={!!noPhoto} onChange={onFile} />
        <p className="field__msg" id="p-photo-msg">{noPhoto || '세로 사진(3:4)이 잘 어울립니다. 사진은 줄여서 이 브라우저에만 저장합니다.'}</p>
      </div>
      <Field label="상품명" req maxLength={40} {...f.bind('p-name')} />
      <div className="field">
        <label className="field__label" htmlFor="p-cate">분류</label>
        <select className="select" id="p-cate" value={cate} onChange={e => setCate(e.target.value as CateSlug)}>{CATS.map(c => <option key={c.slug} value={c.slug}>{c.ko}</option>)}</select>
      </div>
      <div className="addr-form__grid">
        <Field label="정가(원)" req inputMode="numeric" {...f.bind('p-price', price)} hint={v['p-price'] && won(+v['p-price'])} />
        <Field label="할인가(원)" inputMode="numeric" {...f.bind('p-sale', price)} hint={v['p-sale'] ? won(+v['p-sale']) : '할인하지 않으면 비워 두세요.'} />
      </div>
      <fieldset className={`field${noColor ? ' is-error' : ''}`} aria-describedby="p-color-msg">
        <legend className="field__label">컬러<span className="req" aria-hidden="true">*</span></legend>
        <div className="adm-checks">
          {PALETTE.map(([hex, name], i) => (
            <label key={name} className="check">
              <input type="checkbox" id={`p-color-${i}`} checked={colors.includes(name)} onChange={e => setColors(l => (e.target.checked ? [...l, name] : l.filter(x => x !== name)))} />
              <span className="swatch" style={{ '--sw': hex } as React.CSSProperties} aria-hidden="true" />{name}
            </label>
          ))}
        </div>
        <p className="field__msg" id="p-color-msg">{noColor}</p>
      </fieldset>
      <Field label="소재" req maxLength={60} placeholder="예: 울 70%, 나일론 30%" {...f.bind('p-mat')} />
      <Field label="상세 제목" maxLength={40} hint="비워 두면 상품명을 씁니다." {...f.bind('p-h')} />
      <div className={`field${copyErr ? ' is-error' : ''}`}>
        <label className="field__label" htmlFor="p-copy">상세 설명<span className="req" aria-hidden="true">*</span></label>
        <textarea className="input wform__text adm-answer" id="p-copy" maxLength={500} required aria-invalid={!!copyErr} aria-describedby="p-copy-msg" value={v['p-copy']} onChange={e => f.set('p-copy', e.target.value)} onBlur={() => { if (v['p-copy']) f.touch('p-copy'); }} />
        <p className="field__msg" id="p-copy-msg">{copyErr}</p>
      </div>
      <fieldset className="field">
        <legend className="field__label">판매 상태</legend>
        <div className="adm-checks">
          {(Object.keys(STATUS) as Status[]).map(k => <label key={k} className="check"><input type="radio" name="p-status" checked={status === k} onChange={() => setStatus(k)} />{STATUS[k]}</label>)}
        </div>
      </fieldset>
      <label className="check"><input type="checkbox" checked={newIn} onChange={e => setNewIn(e.target.checked)} /> 신상품(NEW)으로 표시</label>
      <div className="wform__actions"><Link className="btn btn--line" to={to.admin('products')}>취소</Link><button className="btn btn--primary" type="submit">저장하기</button></div>
      <p className={`mform__done${done ? ' is-err' : ''}`} role="status">{done}</p>
    </form>
  );
}
