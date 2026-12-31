// 상단 띠배너 · 헤더 · 모바일 메뉴
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CATS } from '../data/products';
import { byId, useDemo } from '../store/demoStore';
import { to } from '../lib/routes';
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from './Icons';

const NAV: [slug: string, label: string][] = [['new', 'NEW'], ...CATS.map(c => [c.slug, c.ko] as [string, string])];
const PAGES: [path: string, label: string][] = [[to.lookbook, '룩북'], [to.about, '브랜드 소개']];

/** 지금 보는 분류: 목록은 ?cate=, 상세는 상품의 분류 */
const useCurrentCate = () => {
  const { pathname, search } = useLocation();
  if (pathname === '/products') return new URLSearchParams(search).get('cate') || '';
  const m = /^\/products\/([^/]+)$/.exec(pathname);
  return m ? byId(m[1])?.cate || '' : '';
};

export default function Header() {
  const demo = useDemo();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cur = useCurrentCate();
  const [open, setOpen] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const user = demo.user();
  const n = demo.cartCount();

  // 페이지를 옮기면 메뉴 닫기
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>('a, button')?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      // 메뉴가 열린 동안 Tab은 메뉴 안에서만 돎
      const els = [...panel.current!.querySelectorAll<HTMLElement>('a, button')];
      const from = e.shiftKey ? els[0] : els[els.length - 1];
      if (document.activeElement !== from && panel.current!.contains(document.activeElement)) return;
      e.preventDefault();
      (e.shiftKey ? els[els.length - 1] : els[0]).focus();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    openBtn.current?.focus();
  };
  const logout = () => {
    demo.logout();
    navigate(to.home);
  };

  return (
    <>
      <div className="topbar">
        <div className="container topbar__in">
          <span>신규 회원 첫 구매 10% 할인</span>
          <span className="hide-m">5만원 이상 무료배송 · 7일 이내 무료 반품</span>
        </div>
      </div>

      <header className="hd">
        <div className="container hd__in">
          <nav className="hd__nav" aria-label="주요 메뉴">
            {NAV.map(([slug, label]) => (
              <Link key={slug} to={to.list(slug)} className="t-link" aria-current={cur === slug ? 'page' : undefined}>{label}</Link>
            ))}
            {PAGES.map(([path, label]) => <Link key={path} to={path} className="t-link" aria-current={pathname === path ? 'page' : undefined}>{label}</Link>)}
          </nav>
          <button ref={openBtn} className="icon-btn hd__menu" type="button" aria-label="메뉴 열기" aria-expanded={open} aria-controls="drawer" onClick={() => setOpen(true)}>
            <MenuIcon />
          </button>
          <Link to={to.home} className="logo" aria-label="ESSAINE 홈">ESSAINE</Link>
          <div className="hd__util">
            <Link className="icon-btn" to={to.search()} aria-label="검색"><SearchIcon /></Link>
            <Link className="icon-btn" to={user ? to.mypage() : to.login()} aria-label={user ? `마이페이지, ${user.name}님` : '로그인'}><UserIcon /></Link>
            <Link className="icon-btn" to={to.cart} aria-label={n ? `장바구니, 상품 ${n}개` : '장바구니'}>
              <BagIcon />
              <span className="count" aria-hidden="true" hidden={n === 0}>{n}</span>
            </Link>
          </div>
        </div>
      </header>

      <div className={`drawer${open ? ' is-open' : ''}`} id="drawer" inert={!open}>
        <div className="drawer__dim" onClick={close} />
        {/* 링크·버튼을 누르면 닫음: ?cate=만 바뀌는 이동이나 같은 주소를 다시 눌러도 닫히게 */}
        <div className="drawer__panel" role="dialog" aria-modal="true" aria-label="전체 메뉴" ref={panel}
          onClick={e => { if ((e.target as Element).closest('a, button')) setOpen(false); }}>
          <div className="drawer__top">
            <Link to={to.home} className="logo">ESSAINE</Link>
            <button className="icon-btn" type="button" aria-label="메뉴 닫기" onClick={close}><CloseIcon /></button>
          </div>
          <nav className="drawer__nav" aria-label="모바일 메뉴">
            {NAV.map(([slug, label]) => <Link key={slug} to={to.list(slug)}>{label}<span aria-hidden="true">→</span></Link>)}
            {PAGES.map(([path, label]) => <Link key={path} to={path}>{label}<span aria-hidden="true">→</span></Link>)}
            <Link to={to.board()}>공지·Q&amp;A<span aria-hidden="true">→</span></Link>
          </nav>
          <div className="drawer__util">
            {user ? (
              <>
                <Link className="btn btn--line btn--sm" to={to.mypage()}>{user.name}님 마이페이지</Link>
                <button className="btn btn--primary btn--sm" type="button" onClick={logout}>로그아웃</button>
              </>
            ) : (
              <>
                <Link className="btn btn--line btn--sm" to={to.login()}>로그인</Link>
                <Link className="btn btn--primary btn--sm" to={to.join}>회원가입</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
