import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';

// 메인 말고는 필요할 때 불러오기 (첫 화면을 가볍게)
const ProductList = lazy(() => import('./pages/ProductList'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Order = lazy(() => import('./pages/Order'));
const OrderDone = lazy(() => import('./pages/OrderDone'));
const Login = lazy(() => import('./pages/Login'));
const Join = lazy(() => import('./pages/Join'));
const FindId = lazy(() => import('./pages/FindId'));
const FindPw = lazy(() => import('./pages/FindPw'));
const MyPage = lazy(() => import('./pages/MyPage'));
const Board = lazy(() => import('./pages/Board'));
const BoardRead = lazy(() => import('./pages/BoardRead'));
const BoardWrite = lazy(() => import('./pages/BoardWrite'));
const About = lazy(() => import('./pages/About'));
const Search = lazy(() => import('./pages/Search'));
const Lookbook = lazy(() => import('./pages/Lookbook'));
const Admin = lazy(() => import('./pages/Admin'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<ProductList />} />
        <Route path="products/:id" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="order" element={<Order />} />
        <Route path="order/:no" element={<OrderDone />} />
        <Route path="login" element={<Login />} />
        <Route path="join" element={<Join />} />
        <Route path="find-id" element={<FindId />} />
        <Route path="find-pw" element={<FindPw />} />
        <Route path="mypage" element={<MyPage />} />
        <Route path="board" element={<Board />} />
        <Route path="board/write" element={<BoardWrite />} />
        <Route path="board/:id" element={<BoardRead />} />
        <Route path="about" element={<About />} />
        <Route path="search" element={<Search />} />
        <Route path="lookbook" element={<Lookbook />} />
        <Route path="admin/:tab?" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
