// 선 아이콘 (모두 장식용: aria-hidden)
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, 'aria-hidden': true } as const;

export const MenuIcon = () => <svg width="22" height="22" viewBox="0 0 22 22" {...base}><path d="M3 7h16M3 15h16" /></svg>;
export const CloseIcon = () => <svg width="22" height="22" viewBox="0 0 22 22" {...base}><path d="M5 5l12 12M17 5L5 17" /></svg>;
export const SearchIcon = () => <svg width="20" height="20" viewBox="0 0 20 20" {...base}><circle cx="9" cy="9" r="6" /><path d="M13.5 13.5L18 18" /></svg>;
export const UserIcon = () => <svg width="20" height="20" viewBox="0 0 20 20" {...base}><circle cx="10" cy="7" r="3.5" /><path d="M3 18c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>;
export const BagIcon = () => <svg width="20" height="20" viewBox="0 0 20 20" {...base}><path d="M4 6h12l-1 12H5L4 6z" /><path d="M7 6V5a3 3 0 016 0v1" /></svg>;
export const HeartIcon = () => <svg width="20" height="20" viewBox="0 0 20 20" {...base}><path d="M10 17s-6.5-3.9-6.5-8.6A3.6 3.6 0 0110 6.3a3.6 3.6 0 016.5 2.1C16.5 13.1 10 17 10 17z" /></svg>;
export const ChevIcon = () => <svg width="16" height="16" viewBox="0 0 16 16" {...base}><path d="M4 6l4 4 4-4" /></svg>;
export const LockIcon = () => <svg width="14" height="14" viewBox="0 0 16 16" {...base}><rect x="3" y="7" width="10" height="7" /><path d="M5 7V5a3 3 0 016 0v2" /></svg>;
export const EyeIcon = () => <svg width="20" height="20" viewBox="0 0 20 20" {...base}><path d="M1.5 10S4.5 4 10 4s8.5 6 8.5 6-3 6-8.5 6S1.5 10 1.5 10z" /><circle cx="10" cy="10" r="2.6" /></svg>;
export const StarIcon = () => <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" /></svg>;

/** 별점: 5점 중 n점 */
export const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`별점 5점 중 ${n}점`}>
    {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < n ? 'on' : ''}><StarIcon /></span>)}
  </span>
);
