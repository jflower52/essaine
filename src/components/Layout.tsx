// 모든 페이지 공통 틀: 건너뛰기 링크 · 헤더 · 본문 · 푸터 · 알림
import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Toast from './Toast';

/** 페이지를 옮기면 맨 위로, #주소가 있으면 그 구역으로 */
function ScrollManager() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0 }); return; }
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(), 60);
    return () => clearTimeout(t);
  }, [pathname, search, hash]);
  return null;
}

export default function Layout() {
  return (
    <>
      <a className="skip" href="#main">본문 바로가기</a>
      <ScrollManager />
      <Header />
      <Suspense fallback={<main id="main" className="container page-loading" />}>
        <Outlet />
      </Suspense>
      <Footer />
      <Toast />
    </>
  );
}
