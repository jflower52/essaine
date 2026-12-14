import { Link } from 'react-router-dom';
import { useToast } from '../store/toast';

export default function Toast() {
  const t = useToast();
  return (
    <div className={`toast${t ? ' is-on' : ''}`} role="status">
      {t && <>{t.text}{t.href && <Link to={t.href}>{t.linkText}</Link>}</>}
    </div>
  );
}
