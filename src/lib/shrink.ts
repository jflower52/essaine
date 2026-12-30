/** 저장 공간을 아끼려고 사진을 가로세로 max px 이하 JPEG로 줄임. 사진이 아니면 '' */
export const shrink = (file: File, max: number) => new Promise<string>(resolve => {
  const im = new Image();
  im.onload = () => {
    const k = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k);
    c.height = Math.round(im.height * k);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; // 투명한 PNG가 검게 나오지 않게
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(im.src);
    resolve(c.toDataURL('image/jpeg', 0.72));
  };
  im.onerror = () => resolve('');
  im.src = URL.createObjectURL(file);
});
