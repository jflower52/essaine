# ESSAINE 에세인 — 여성 컨템포러리 쇼핑몰 데모 (React · TypeScript)

미니멀 여성복 브랜드 **ESSAINE**의 쇼핑몰을 React와 TypeScript로 만든 포트폴리오 사이트입니다.
서버 없이도 실제 쇼핑몰처럼 장바구니부터 주문, 마이페이지, 게시판까지 이어집니다.

**사이트 보기:** https://jflower52.github.io/essaine/

> 가상 브랜드입니다. 실제 결제 · 배송은 없으며, 입력한 정보는 보는 사람의 브라우저(localStorage)에만 저장됩니다.
> 실제 비밀번호나 개인정보는 넣지 마세요.

## 데모 계정
| 아이디 | 비밀번호 |
|---|---|
| `demo` | `demo1234` |

푸터의 **데모 데이터 처음으로** 버튼을 누르면 장바구니 · 회원 · 주문 · 게시글이 처음 상태로 돌아갑니다.

## 직접 해 볼 수 있는 것
- **상품**: 목록 정렬 · 필터, 상품 16종별 상세(색상 · 사이즈 선택, 품절 처리, 사이즈표, 후기, Q&A)
- **장바구니**: 담기 · 수량 · 선택 삭제, 5만 원 이상 무료배송 계산
- **주문서**: 회원 정보 자동 입력, 쿠폰 · 적립금 사용, 결제 수단 선택, 주문 완료 · 무통장 입금 안내
- **회원**: 가입(아이디 중복 확인) · 로그인 · 로그아웃, 아이디 찾기 · 비밀번호 재설정, 비회원 주문 조회
- **마이페이지**: 등급 · 적립금 · 쿠폰, 기간별 주문 내역, 주문 취소, 배송지 관리, 관심상품
- **게시판**: 공지 · 상품 Q&A(비밀글) · 구매 후기(별점 · 사진) 작성과 목록 반영
- **기타**: 검색, 룩북, 브랜드 소개, 모바일 메뉴, 반응형(1440 · 1024 · 768 · 390px)

## 주소
| 주소 | 내용 |
|---|---|
| `/` | 메인 |
| `/products?cate=` · `/products/:id` | 상품 목록 · 상세 |
| `/cart` · `/order` · `/order/:주문번호` | 장바구니 · 주문서 · 주문 완료(상세) |
| `/login` · `/join` · `/find-id` · `/find-pw` | 로그인 · 회원가입 · 찾기 |
| `/mypage` | 마이페이지 (로그인 필요) |
| `/board?board=` · `/board/:id` · `/board/write` | 게시판 목록 · 글 보기 · 글쓰기 |
| `/search?q=` · `/lookbook` · `/about` | 검색 · 룩북 · 브랜드 소개 |
| `/design-system.html` | 색상 · 글꼴 · 버튼 · 폼 · 카드 디자인 기준 |

## 구조
```
src/main.tsx            시작점: 라우터 · 공통 스타일
src/App.tsx             주소별 페이지 연결 (메인 외에는 필요할 때 불러옴)
src/pages/              페이지 18개 (없는 주소 안내 포함)
src/components/         헤더 · 푸터 · 상품 카드 · 입력칸 · 알림 등 공통 부품
src/store/demoStore.ts  데모 저장소: 장바구니 · 관심상품 · 회원 · 주문 · 게시글 (useSyncExternalStore)
src/data/               상품 · 게시판 데이터와 타입
src/lib/                금액 · 날짜 형식, 폼 검사(useForm), 주소 모음
src/styles/             색상 변수 · 공통 부품 · 페이지별 CSS
public/                 디자인 가이드(design-system.html)와 그 페이지가 쓰는 CSS
scripts/                배포용 404.html 만들기, GitHub Pages 미리보기 서버
```

## 실행
```
npm install
npm run dev            # 개발 서버 http://localhost:5520/essaine/
npm run build          # dist/ 에 배포용 파일 만들기
npm run preview:pages  # GitHub Pages처럼 dist 미리 보기 http://localhost:5530/essaine/
```

`main` 브랜치에 올리면 GitHub Actions가 빌드해서 GitHub Pages에 자동으로 올립니다.

## 기술
- React 19 · TypeScript(strict) · React Router 7 · Vite 8
- 상태 관리: 외부 저장소 + `useSyncExternalStore`, 다른 탭과 자동 동기화
- 웹 접근성: 키보드 이동, 스크린리더용 이름, 폼 오류 안내
- 사진: [Unsplash](https://unsplash.com) (상품 사진은 분위기용 예시 이미지)
