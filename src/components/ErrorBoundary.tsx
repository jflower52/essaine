// 화면 오류 처리: 새 버전 배포로 옛 화면 파일이 없어졌을 때 한 번 새로고침하고, 그래도 안 되면 안내를 보여 줌
import { Component } from 'react';
import type { ReactNode } from 'react';

const KEY = 'essaine-reloaded';

interface Props { path: string; children: ReactNode }

export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch() {
    // 같은 주소에서는 한 번만 (새로고침 반복 방지)
    try {
      if (sessionStorage.getItem(KEY) === this.props.path) return;
      sessionStorage.setItem(KEY, this.props.path);
      window.location.reload();
    } catch { /* 저장 공간을 못 쓰면 안내만 보여 줌 */ }
  }

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.path !== this.props.path) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main id="main" className="container join">
        <div className="join__head"><h1 className="t-h2 t-ko-head">화면을 불러오지 못했습니다</h1></div>
        <p className="t-muted" role="alert">인터넷 연결을 확인하고 새로고침해 주세요.</p>
        <div className="join__done-cta"><button className="btn btn--primary" type="button" onClick={() => window.location.reload()}>새로고침</button></div>
      </main>
    );
  }
}
