import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

// 공통 스타일 → 페이지 스타일
import './styles/tokens.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/main.css';
import './styles/list.css';
import './styles/detail.css';
import './styles/cart.css';
import './styles/member.css';
import './styles/mypage.css';
import './styles/order.css';
import './styles/board.css';
import './styles/about.css';
import './styles/search.css';
import './styles/lookbook.css';
import './styles/admin.css';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={base}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
