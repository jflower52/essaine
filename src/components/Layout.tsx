// 모든 페이지 공통 틀: 건너뛰기 링크 · 헤더 · 본문 · 푸터 · 알림
import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReset } from '../lib/useReset';
import { useDemo } from '../store/demoStore';
import Header from './Header';
import Footer from './Footer';
import Toast from './Toast';
import ErrorBoundary from './ErrorBoundary';

/** 페이지를 옮기면 맨 위로, #주소가 있으면 그 구역으로 */
function ScrollManager() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0 }); return; }
    // 화면 파일을 아직 받는 중일 수 있어 구역이 나타날 때까지 기다림 (최대 6초)
    let left = 100;
    const t = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      el?.scrollIntoView();
      if (el || --left === 0) clearInterval(t);
    }, 60);
    return () => clearInterval(t);
  }, [pathname, search, hash]);
  return null;
}

export default function Layout() {
  const demo = useDemo();
  const reset = useReset();
  const { pathname } = useLocation();
  const admin = pathname.startsWith('/admin'); // 관리자 화면은 자체 머리글을 씀
  return (
    <>
      <a className="skip" href="#main">본문 바로가기</a>
      <ScrollManager />
      {!admin && <Header />}
      {demo.unsaved() && <div className="save-warn" role="alert">저장하지 못했습니다. 새로고침하면 방금 바꾼 내용이 사라집니다. <button type="button" onClick={reset}>데모 데이터 처음으로</button></div>}
      <ErrorBoundary path={pathname}>
        <Suspense fallback={<main id="main" className="container page-loading" />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
      {!admin && <Footer />}
      <Toast />
    </>
  );
}
