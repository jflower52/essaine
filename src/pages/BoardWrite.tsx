// 글쓰기: 상품 문의(비밀글 비밀번호) · 구매 후기(별점 · 사진)
import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import { BOARD_NAMES, QNA_CATES as QCATES } from '../data/boardPosts';
import { byId, useDemo } from '../store/demoStore';
import { toast } from '../store/toast';
import { StarIcon } from '../components/Icons';
import { hash, won } from '../lib/format';
import { focusFirst, useForm } from '../lib/useForm';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

type WBoard = 'qna' | 'review';
const POINT_MSG = '배송 완료된 주문에서 쓴 후기는 적립금을 드립니다. 사진 후기 2,000원, 글 후기 500원 (주문당 한 번).';

/** 저장 공간을 아끼려고 사진은 가로세로 320px 이하 JPEG로 줄여서 보관 */
const shrink = (file: File) => new Promise<string>(resolve => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, 320 / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k);
    c.height = Math.round(im.height * k);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(im.src);
    resolve(c.toDataURL('image/jpeg', 0.72));
  };
  im.onerror = () => resolve('');
  im.src = URL.createObjectURL(file);
});

export default function BoardWrite() {
  const demo = useDemo();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [board, setBoard] = useState<WBoard>(params.get('board') === 'review' ? 'review' : 'qna');
  const [cate, setCate] = useState(QCATES[0]);
  const [rating, setRating] = useState(5);
  const [secret, setSecret] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const [fileMsg, setFileMsg] = useState(POINT_MSG);
  const [done, setDone] = useState('');
  const label = board === 'review' ? '후기 쓰기' : '문의하기';
  useTitle(label);

  // 상품 상세나 마이페이지에서 넘어오면 상품 · 주문을 미리 골라 둠
  const fromOrder = demo.myOrder(params.get('order'));
  const f = useForm({ 'w-prd': byId(params.get('pid')) ? params.get('pid')! : '', 'w-title': '', 'w-body': '', 'w-pw': '' }, {
    'w-prd': v => (board === 'review' && !v ? '후기를 남길 상품을 골라 주세요.' : ''),
    'w-title': v => (v.length < 2 ? '제목을 2자 이상 입력해 주세요.' : ''),
    'w-body': v => (v.length < 10 ? `내용을 10자 이상 입력해 주세요. (지금 ${v.length}자)` : /01[016789]-?\d{3,4}-?\d{4}/.test(v) ? '전화번호는 적지 말아 주세요. 필요하면 답변할 때 따로 확인합니다.' : ''),
    'w-pw': v => (board !== 'qna' || !secret || /^\d{4,}$/.test(v) ? '' : '비밀번호를 숫자 4자리 이상으로 정해 주세요.'),
  });
  const v = f.values;
  const orderItem = fromOrder?.items.find(i => i.id === v['w-prd']);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files || [])].filter(x => x.type.startsWith('image/'));
    setFileMsg(files.length > 3 ? '사진은 3장까지 올릴 수 있습니다. 앞의 3장만 첨부합니다.' : POINT_MSG);
    setPhotos((await Promise.all(files.slice(0, 3).map(shrink))).filter(Boolean));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = f.validate();
    if (bad.length) { setDone(''); focusFirst(bad); return; }
    const review = board === 'review';
    const isSecret = !review && secret;
    const before = demo.user()?.points ?? 0;
    try {
      const post = demo.addPost({
        board, pid: v['w-prd'], title: v['w-title'].trim(), body: v['w-body'].trim(),
        cate: review ? '' : cate,
        rating: review ? rating : 0,
        opt: orderItem ? `${orderItem.color} / ${orderItem.size}` : '',
        orderNo: orderItem && fromOrder ? fromOrder.no : '',
        photos, secret: isSecret, pw: isSecret ? hash(v['w-pw'].trim()) : '',
      });
      const got = (demo.user()?.points ?? 0) - before;
      toast(review ? `후기를 등록했습니다.${got ? ` 적립금 ${won(got)}을 드렸습니다.` : ''}` : '문의를 등록했습니다.');
      // mine: 방금 쓴 비밀글은 비밀번호를 다시 묻지 않음
      navigate(review ? `${to.product(post.pid)}#reviews` : to.post(post.id), { state: { mine: true } });
    } catch {
      setDone('저장 공간이 부족합니다. 사진을 줄이거나 빼고 다시 등록해 주세요.');
    }
  };

  const bodyErr = f.error('w-body');
  return (
    <main id="main" className="container bd bd--write">
      <nav className="crumb" aria-label="현재 위치"><ol><li><Link to={to.home}>홈</Link></li><li><Link to={to.board(board)}>{BOARD_NAMES[board]}</Link></li></ol></nav>
      <h1 className="t-h2 t-ko-head">{label}</h1>
      <form className="mform wform" noValidate onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor="w-board">게시판</label>
          <div className="field__row">
            <select className="select" id="w-board" value={board} onChange={e => setBoard(e.target.value as WBoard)}>
              <option value="qna">상품 Q&amp;A</option><option value="review">구매 후기</option>
            </select>
          </div>
        </div>
        {board === 'qna' && (
          <div className="field">
            <label className="field__label" htmlFor="w-cate">분류</label>
            <div className="field__row"><select className="select" id="w-cate" value={cate} onChange={e => setCate(e.target.value)}>{QCATES.map(c => <option key={c}>{c}</option>)}</select></div>
          </div>
        )}
        <div className={`field${f.error('w-prd') ? ' is-error' : ''}`}>
          <label className="field__label" htmlFor="w-prd">상품 {board === 'qna' && <span className="t-muted">(선택)</span>}</label>
          <div className="field__row">
            <select className="select" id="w-prd" value={v['w-prd']} aria-describedby="w-prd-msg" aria-invalid={!!f.error('w-prd')} onChange={e => { f.set('w-prd', e.target.value); f.touch('w-prd'); }}>
              <option value="">상품을 고르지 않음</option>
              {PRODUCTS.map(p => <option key={p.id} value={p.id}>{p.name}{p.soldout ? ' (품절)' : ''}</option>)}
            </select>
          </div>
          <p className="field__msg" id="w-prd-msg">{f.error('w-prd')}</p>
        </div>
        {board === 'review' && (
          <fieldset className="field rate">
            <legend className="field__label">별점<span className="req" aria-hidden="true">*</span></legend>
            <div className="rate__stars">
              {[5, 4, 3, 2, 1].map(n => (
                <label key={n}><input type="radio" name="rate" value={n} checked={rating === n} onChange={() => setRating(n)} /><span className="sr-only">{n}점</span><StarIcon /></label>
              ))}
            </div>
          </fieldset>
        )}
        <div className={`field${f.error('w-title') ? ' is-error' : ''}`}>
          <label className="field__label" htmlFor="w-title">제목<span className="req" aria-hidden="true">*</span></label>
          <div className="field__row"><input className="input" id="w-title" maxLength={60} required aria-describedby="w-title-msg" aria-invalid={!!f.error('w-title')} {...pick(f.bind('w-title'))} /></div>
          <p className="field__msg" id="w-title-msg">{f.error('w-title')}</p>
        </div>
        <div className={`field${bodyErr ? ' is-error' : ''}`}>
          <label className="field__label" htmlFor="w-body">내용<span className="req" aria-hidden="true">*</span></label>
          <textarea
            className="input wform__text" id="w-body" rows={8} maxLength={1000} required aria-describedby="w-body-msg" aria-invalid={!!bodyErr}
            placeholder="10자 이상 적어 주세요. 주문번호, 전화번호 같은 개인정보는 적지 말아 주세요."
            value={v['w-body']} onChange={e => f.set('w-body', e.target.value)} onBlur={() => { if (v['w-body']) f.touch('w-body'); }}
          />
          <p className="field__msg" id="w-body-msg">{bodyErr || <><span>{v['w-body'].length}</span> / 1000자</>}</p>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="w-file">사진 첨부 <span className="t-muted">(선택, 최대 3장)</span></label>
          <input className="wform__file" id="w-file" type="file" accept="image/*" multiple aria-describedby="w-file-msg" onChange={onFiles} />
          <p className="field__msg" id="w-file-msg">{fileMsg}</p>
          <ul className="thumbs">{photos.map((src, i) => <li key={i}><img src={src} alt={`첨부 사진 ${i + 1}`} /></li>)}</ul>
        </div>
        {board === 'qna' && (
          <>
            <label className="check"><input type="checkbox" id="w-secret" checked={secret} onChange={e => setSecret(e.target.checked)} /> 비밀글로 쓰기</label>
            {secret && (
              <div className={`field${f.error('w-pw') ? ' is-error' : ''}`}>
                <label className="field__label" htmlFor="w-pw">글 비밀번호<span className="req" aria-hidden="true">*</span></label>
                <div className="field__row"><input className="input" id="w-pw" type="password" inputMode="numeric" autoComplete="off" placeholder="숫자 4자리 이상" aria-describedby="w-pw-msg" aria-invalid={!!f.error('w-pw')} {...pick(f.bind('w-pw'))} /></div>
                <p className="field__msg" id="w-pw-msg">{f.error('w-pw') || '비밀글을 다시 열 때 필요합니다.'}</p>
              </div>
            )}
          </>
        )}
        <div className="wform__actions"><Link className="btn btn--line" to={to.board(board)}>취소</Link><button className="btn btn--primary" type="submit">등록하기</button></div>
        <p className={`mform__done${done ? ' is-err' : ''}`} role="status">{done}</p>
      </form>
    </main>
  );
}

/** bind() 결과에서 input에 넘길 값만 */
const pick = ({ value, onChange, onBlur }: { value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; onBlur: () => void }) => ({ value, onChange, onBlur });
