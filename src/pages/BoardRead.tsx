// 글 보기 (/board/:id): 공지 · 저널 · 상품 문의(비밀글 잠금) · 이 브라우저에서 쓴 후기
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BOARD_NAMES, readablePosts } from '../data/boardPosts';
import type { ReadablePost } from '../data/boardPosts';
import { byId, useDemo } from '../store/demoStore';
import ProductLink from '../components/ProductLink';
import { LockIcon, Stars } from '../components/Icons';
import { dot, hash, img } from '../lib/format';
import { to } from '../lib/routes';
import { useTitle } from '../lib/useTitle';
import NotFound from './NotFound';

/** 예시 비밀글의 비밀번호: 데모라 화면에 함께 안내 */
const SEED_PW = '1234';

export default function BoardRead() {
  const demo = useDemo();
  const { id } = useParams();
  const all = readablePosts(demo.posts());
  const cur = all.find(x => x.id === id);
  useTitle(cur ? cur.title : '게시글');
  if (!cur) return <NotFound what="게시글" />;

  const same = all.filter(x => x.kind === cur.kind);
  const i = same.indexOf(cur);
  const nav: [label: string, p: ReadablePost | undefined][] = [['이전 글', same[i + 1]], ['다음 글', same[i - 1]]];

  return (
    <main id="main" className="container bd bd--read">
      <nav className="crumb" aria-label="현재 위치"><ol><li><Link to={to.home}>홈</Link></li><li><Link to={to.board(cur.kind)}>{BOARD_NAMES[cur.kind]}</Link></li></ol></nav>
      <Post key={cur.id} p={cur} />
      <nav className="post-nav" aria-label="이전 글, 다음 글">
        {nav.map(([label, p]) => p && (
          <Link key={label} to={to.post(p.id)}><span>{label}</span><b>{p.kind === 'qna' && p.secret ? '(비밀글) ' : ''}{p.title}</b></Link>
        ))}
      </nav>
      <div className="post__foot"><Link className="btn btn--line" to={to.board(cur.kind)}>목록으로</Link></div>
    </main>
  );
}

function Post({ p }: { p: ReadablePost }) {
  const demo = useDemo();
  const answer = demo.answers()[p.id] || (p.kind === 'qna' && p.seed?.a);
  const secret = p.kind === 'qna' && p.secret;
  const mine = !!(useLocation().state as { mine?: boolean } | null)?.mine;
  const [open, setOpen] = useState(!secret || mine || demo.isAdmin());
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  const unlock = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,}$/.test(pw)) { setErr('비밀번호는 숫자 4자리 이상입니다.'); document.getElementById(`pw-${p.id}`)?.focus(); return; }
    if (p.kind === 'qna' && hash(pw) !== (p.user ? p.user.pw : hash(SEED_PW))) {
      setErr('비밀번호가 맞지 않습니다.');
      (document.getElementById(`pw-${p.id}`) as HTMLInputElement | null)?.select();
      return;
    }
    setOpen(true);
    setTimeout(() => document.getElementById(`body-${p.id}`)?.focus(), 0);
  };

  const meta = 'n' in p
    ? [<span key="w">ESSAINE</span>, <span key="d">{dot(p.n.d)}</span>, <span key="v">조회 {p.n.v.toLocaleString('ko-KR')}</span>]
    : p.kind === 'qna' && p.seed
      ? [<span key="c">{p.seed.c}</span>, <span key="w">{p.seed.w}</span>, <span key="d">{dot(p.seed.d)}</span>]
      : p.user
        ? [p.user.cate ? <span key="c">{p.user.cate}</span> : null, p.user.rating ? <span key="r"><Stars n={p.user.rating} /></span> : null, <span key="w">{p.user.w}</span>, <span key="d">{dot(p.user.d)}</span>]
        : [];

  const prdId = p.kind === 'qna' ? (p.seed?.p || p.user?.pid) : p.kind === 'review' ? p.user.pid : '';
  const prd = byId(prdId);

  return (
    <article className="post" aria-labelledby={`t-${p.id}`}>
      <header className="post__head">
        <p className="post__board">{BOARD_NAMES[p.kind]}</p>
        <h1 className="t-h3 t-ko-head" id={`t-${p.id}`}>{p.title}</h1>
        <p className="post__meta">{meta}</p>
      </header>
      {!open && (
        <form className="lock" onSubmit={unlock}>
          <LockIcon />
          <p>비밀글입니다. 글을 쓸 때 정한 비밀번호를 입력해 주세요.{p.kind === 'qna' && p.seed && ` 예시 글의 비밀번호는 ${SEED_PW}입니다.`}</p>
          <div className="lock__row">
            <label className="sr-only" htmlFor={`pw-${p.id}`}>비밀번호</label>
            <input className="input" id={`pw-${p.id}`} type="password" inputMode="numeric" autoComplete="off" placeholder="비밀번호 4자리 이상" aria-describedby={`pw-${p.id}-msg`} aria-invalid={!!err} value={pw} onChange={e => setPw(e.target.value)} />
            <button className="btn btn--primary" type="submit">확인</button>
          </div>
          <p className="field__msg" id={`pw-${p.id}-msg`}>{err}</p>
        </form>
      )}
      {open && (
        <div className="post__body" id={`body-${p.id}`} tabIndex={secret ? -1 : undefined}>
          {'n' in p && p.n.img && <img className="post__cover" src={img(p.n.img, 1000, 750)} alt="" width={1000} height={750} />}
          {'n' in p && p.n.body.map((t, i) => <p key={i}>{t}</p>)}
          {!('n' in p) && (
            <>
              {prd && <ProductLink p={prd} className="post__prd"><img src={img(prd.img, 120, 160)} alt="" width={48} height={64} /><span>{prd.name}</span></ProductLink>}
              {p.user?.opt && <p className="t-sm t-muted">{p.user.opt}</p>}
              {p.kind === 'qna' && p.seed && <p>{p.seed.q}</p>}
              {p.user && p.user.body.split('\n').filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
              {p.user?.photos.map((src, i) => <img key={i} className="post__photo" src={src} alt={`첨부 사진 ${i + 1}`} width={240} height={240} />)}
              {p.kind === 'qna' && (answer
                ? <div className="answer"><p className="answer__who">ESSAINE 답변</p>{answer.split('\n').filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}</div>
                : <div className="answer is-wait"><p>답변을 준비하고 있습니다. 영업일 기준 1일 안에 답변드립니다.</p></div>)}
            </>
          )}
        </div>
      )}
    </article>
  );
}
