// 게시판 목록: 공지사항 · 상품 Q&A(분류) · 구매 후기(사진만) · 제목 검색
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BOARD_NAMES, isBoard, NOTICES, SEED_QNA, SEED_REVIEWS } from '../data/boardPosts';
import type { BoardName } from '../data/boardPosts';
import { byId, useDemo } from '../store/demoStore';
import { LockIcon, Stars } from '../components/Icons';
import { dot, img } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';

const QCATES = ['전체', '상품', '배송', '교환·반품', '기타'];

const Pager = () => (
  <nav className="pager" aria-label="페이지">
    <a aria-disabled="true" aria-label="이전 페이지">‹</a><a aria-current="page">1</a><a aria-disabled="true" aria-label="다음 페이지">›</a>
  </nav>
);

export default function Board() {
  const demo = useDemo();
  const [params] = useSearchParams();
  const b = params.get('board');
  const board: BoardName = isBoard(b) ? b : 'notice';
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [qcate, setQcate] = useState('전체');
  const [photoOnly, setPhotoOnly] = useState(false);
  useTitle(BOARD_NAMES[board]);

  const hit = (text: string) => !q || text.includes(q);
  const notices = NOTICES.filter(n => hit(n.t));
  const qnas = [
    ...demo.posts('qna').map(p => ({ id: p.id, c: p.cate, p: p.pid, t: p.title, w: p.w, d: p.d, s: p.secret, done: false })),
    ...SEED_QNA,
  ].filter(x => hit(x.t) && (qcate === '전체' || x.c === qcate));
  const reviews = [
    ...demo.posts('review').map(p => ({ key: p.id, p: p.pid, st: p.rating, w: p.w, d: p.d, o: p.opt, b: '', title: p.title, t: p.body, img: '', photo: p.photos[0] || '' })),
    ...SEED_REVIEWS.map((r, i) => ({ key: `s${i}`, ...r, title: '', photo: '' })),
  ].filter(r => hit(`${r.title} ${r.t}`) && (!photoOnly || r.img || r.photo));

  const search = (e: FormEvent) => { e.preventDefault(); setQ(input.trim()); };
  const empty = <p className="bd__empty">검색 결과가 없습니다.</p>;

  return (
    <main id="main" className="container bd">
      <nav className="crumb" aria-label="현재 위치"><ol><li><Link to={to.home}>홈</Link></li><li aria-current="page">{BOARD_NAMES[board]}</li></ol></nav>
      <div className="bd__head">
        <h1 className="t-h2 t-ko-head">{BOARD_NAMES[board]}</h1>
        <nav className="bd-tabs" aria-label="게시판 종류">
          {(Object.keys(BOARD_NAMES) as BoardName[]).map(k => (
            <Link key={k} to={to.board(k)} replace aria-current={k === board ? 'page' : undefined}>{BOARD_NAMES[k]}</Link>
          ))}
        </nav>
      </div>

      {board === 'notice' && (
        <section data-board="notice" aria-label="공지사항 목록">
          <div className="bd__bar"><p className="t-sm t-muted">전체 <b>{notices.length}</b>건</p></div>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="공지사항 표">
            <table className="bd-table">
              <thead><tr><th scope="col">번호</th><th scope="col">제목</th><th scope="col">작성자</th><th scope="col">작성일</th><th scope="col">조회</th></tr></thead>
              <tbody>
                {notices.map(n => (
                  <tr key={n.id} className={n.pin ? 'is-pin' : undefined}>
                    <td>{n.pin ? <span className="pin">공지</span> : NOTICES.length - NOTICES.indexOf(n)}</td>
                    <td className="bd-table__t"><Link to={to.post(n.id)}>{n.t}</Link></td>
                    <td>ESSAINE</td><td>{dot(n.d)}</td><td>{n.v.toLocaleString('ko-KR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!notices.length && empty}
          <Pager />
        </section>
      )}

      {board === 'qna' && (
        <section data-board="qna" aria-label="상품 Q&A 목록">
          <div className="bd__bar">
            <div className="bd-cates" role="group" aria-label="분류">
              {QCATES.map(c => <button key={c} type="button" aria-pressed={qcate === c} onClick={() => setQcate(c)}>{c}</button>)}
            </div>
            <Link className="btn btn--primary btn--sm" to={to.write('qna')}>문의하기</Link>
          </div>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="상품 Q&A 표">
            <table className="bd-table">
              <thead><tr><th scope="col">분류</th><th scope="col">제목</th><th scope="col">작성자</th><th scope="col">작성일</th><th scope="col">상태</th></tr></thead>
              <tbody>
                {qnas.map(x => (
                  <tr key={x.id}>
                    <td>{x.c}</td>
                    <td className="bd-table__t">
                      <Link to={to.post(x.id)}>{x.s && <><LockIcon /><span className="sr-only">비밀글</span></>}<span>{x.t}</span></Link>
                      {x.p && byId(x.p) && <small>{byId(x.p)!.name}</small>}
                    </td>
                    <td>{x.w}</td><td>{dot(x.d)}</td>
                    <td><span className={`state${x.done ? ' is-done' : ''}`}>{x.done ? '답변 완료' : '답변 대기'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!qnas.length && empty}
          <Pager />
        </section>
      )}

      {board === 'review' && (
        <section data-board="review" aria-label="구매 후기 목록">
          <div className="bd__bar">
            <label className="check"><input type="checkbox" checked={photoOnly} onChange={e => setPhotoOnly(e.target.checked)} /> 사진 후기만 보기</label>
            <Link className="btn btn--primary btn--sm" to={to.write('review')}>후기 쓰기</Link>
          </div>
          <ul className="rv-board">
            {reviews.map(r => {
              const p = byId(r.p)!;
              return (
                <li key={r.key} className="rvb">
                  <Link className="rvb__prd" to={to.product(p.id)}><img src={img(p.img, 160, 214)} alt="" width={64} height={85} loading="lazy" /><span>{p.name}</span></Link>
                  <div className="rvb__body">
                    <div className="rvb__meta"><Stars n={r.st} /><span>{r.w}</span><span>{dot(r.d)}</span></div>
                    {(r.o || r.b) && <p className="rvb__opt">{[r.o, r.b].filter(Boolean).join(' · ')}</p>}
                    <p className="rvb__text">{r.title && <><b>{r.title}</b>{' '}</>}{r.t}</p>
                  </div>
                  {r.img && <img className="rvb__img" src={img(r.img, 240, 240)} alt={`구매자가 올린 ${p.name} 착용 사진`} width={112} height={112} loading="lazy" />}
                  {r.photo && <img className="rvb__img" src={r.photo} alt={`구매자가 올린 ${p.name} 사진`} width={112} height={112} />}
                </li>
              );
            })}
          </ul>
          {!reviews.length && empty}
          <p className="rv-note">포트폴리오용 예시 후기입니다.</p>
          <Pager />
        </section>
      )}

      <form className="bd-search" role="search" onSubmit={search}>
        <label className="sr-only" htmlFor="bd-q">게시글 검색</label>
        <input className="input" id="bd-q" type="search" placeholder="제목으로 검색" value={input} onChange={e => { setInput(e.target.value); if (!e.target.value) setQ(''); }} />
        <button className="btn btn--line" type="submit">검색</button>
      </form>
    </main>
  );
}
