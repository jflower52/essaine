import { useEffect } from 'react';

/** 브라우저 탭 제목: "제목 | ESSAINE 에세인" */
export const useTitle = (title: string | null) => {
  useEffect(() => {
    document.title = title ? `${title} | ESSAINE 에세인` : 'ESSAINE 에세인 | 꼭 필요한 것만 남긴 여성복';
  }, [title]);
};
