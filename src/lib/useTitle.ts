import { useEffect } from 'react';

let path = ''; // 마지막으로 연 주소

/** 화면이 바뀌면 본문으로 포커스를 옮겨 스크린리더와 키보드가 새 화면부터 읽게 함 */
const focusMain = () => {
  const moved = path && path !== location.pathname;
  path = location.pathname;
  const main = document.getElementById('main');
  if (!moved || !main) return;
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
};

/** 브라우저 탭 제목: "제목 | ESSAINE 에세인" */
export const useTitle = (title: string | null) => {
  useEffect(() => {
    document.title = title ? `${title} | ESSAINE 에세인` : 'ESSAINE 에세인 | 꼭 필요한 것만 남긴 여성복';
    focusMain();
  }, [title]);
};
