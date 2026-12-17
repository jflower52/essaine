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

## 반응형
화면 너비에 따라 배치가 바뀝니다.

| 구간 | 너비 | 상품 목록 | 상품 상세 | 메뉴 |
|---|---|---|---|---|
| 휴대폰 | 767px 이하 | 2열 | 사진 아래 정보, 하단 고정 구매 바 | ☰ 버튼 |
| 태블릿 | 768~1024px | 3열 | 사진과 정보 좌우 배치 | ☰ 버튼 |
| PC | 1025px 이상 | 4열 | 작은 사진 목록 · 큰 사진 · 정보 | 1181px부터 위쪽 메뉴 |

확인한 화면 크기 (2026.12 기준, 배포된 사이트에서 22개 화면)
- 휴대폰: 360 · 375 · 390px
- 태블릿: 768px(아이패드 미니 세로) · 820px(아이패드 에어 세로) · 1024px(가로)
- PC: 1280 · 1440 · 1920px

확인한 항목
- 가로 스크롤이 생기거나 화면 밖으로 넘치는 요소가 없음
- 글자와 버튼이 서로 겹치지 않음
- 메인 카테고리 이름(320~1440px)과 상품 상세 구매 버튼(360~1280px) 글자가 두 줄로 나뉘지 않음
- 모바일 메뉴 열기 · 닫기, Esc로 닫기

## 검토 후 수정
2026.12 코드 전체를 네 번 검토하고(1차 7가지, 재검토 4가지, 3차 3가지, 4차 3가지), 나온 17가지 중 16가지를 고쳤습니다. 테스트는 모두 9개입니다.

| 구분 | 문제 | 고친 내용 |
|---|---|---|
| 버그 | 주문을 취소해도 쓴 쿠폰이 돌아오지 않음 | 주문에 쓴 쿠폰을 저장하고 취소 때 돌려줌 |
| 버그 | 한국보다 서쪽 시간대에서 날짜가 하루 빠르게 보임 | 날짜를 보는 사람의 지역 자정으로 읽음 |
| 버그 | 없는 상품 주소에서 메뉴 '아우터'가 선택된 것처럼 보임 | 상품이 없으면 메뉴를 강조하지 않음 |
| 테스트 | 금액 계산에 테스트가 없음 | 쿠폰 계산을 저장소로 옮기고 테스트 7개 추가 (`npm test`) |
| 정리 | 디자인 가이드용 CSS 사본이 따로 있음(264줄) | 사본을 지우고 사이트 원본 CSS를 같이 씀 |
| 정리 | 문의 분류 목록이 두 곳에 따로 있음 | 한 곳(`QNA_CATES`)에서 같이 씀 |
| 정리 | 쓰지 않는 코드 | 삭제 |
| 재검토 · 배포 | 배포할 때 테스트를 돌리지 않음 | 테스트가 실패하면 배포하지 않음 |
| 재검토 · 버그 | 기한이 지난 쿠폰도 주문서에서 쓸 수 있음 | 기한(마지막 날 포함)이 남은 쿠폰만 보여 줌 |
| 재검토 · 버그 | 푸터의 이용약관 · 개인정보처리방침이 빈 링크 | 개인정보처리방침은 공지 글로 연결, 이용약관은 글자로 |
| 재검토 · 정리 | 후기 · 문의 목록 만드는 코드가 두 곳에 있음 | 한 곳(`reviewRows`, `qnaRows`)에서 같이 씀 |
| 3차 · 버그 | 모바일 메뉴가 상품 목록끼리(`?cate=`) 이동하면 닫히지 않음 | 메뉴 안의 링크 · 버튼을 누르면 닫음 |
| 3차 · 버그 | 마이페이지 쿠폰 수에 기한 지난 쿠폰도 들어감 | 쓸 수 있는 쿠폰만 세고, 지난 쿠폰은 '기간 만료'로 표시 |
| 3차 · 버그 | 사지 않은 상품의 후기로도 적립금이 계속 쌓임 | 배송 완료된 내 주문의 후기만, 주문당 한 번 적립 (테스트 2개 추가) |
| 4차 · 사용성 | 검색어를 바꾼 뒤 뒤로 가기를 누르면 검색 화면을 벗어남 | 검색어마다 기록을 남겨 앞 검색어로 돌아감 |
| 4차 · 사용성 | 카카오 · 네이버 간편 로그인 버튼이 눌러도 반응 없음 | 데모 계정으로 로그인하라는 안내를 띄움 |
| 4차 · 남겨 둠 | 이름과 휴대폰 번호가 같은 회원이 둘이면 아이디 찾기가 하나만 보여 줌 | 데모에서는 거의 생기지 않는 경우라 그대로 둠 |

## 파일 구조
```
essaine-react/
├─ .github/workflows/
│  └─ deploy.yml          main에 올리면 빌드 후 GitHub Pages에 자동 배포
├─ public/                빌드 때 그대로 복사되는 파일
│  └─ design-system.html  디자인 가이드 페이지 (CSS는 src/styles 원본을 씀)
├─ scripts/
│  ├─ spa-fallback.mjs    빌드 후 404.html 만들기 (깊은 주소 처리) · 가이드 CSS 복사
│  └─ pages-preview.mjs   GitHub Pages처럼 미리 보는 서버
├─ src/
│  ├─ main.tsx            시작점: 라우터 · 공통 스타일 불러오기
│  ├─ App.tsx             주소별 페이지 연결
│  ├─ pages/              페이지 18개
│  │  ├─ Home.tsx              메인
│  │  ├─ ProductList.tsx       상품 목록
│  │  ├─ ProductDetail.tsx     상품 상세
│  │  ├─ Cart.tsx              장바구니
│  │  ├─ Order.tsx             주문서
│  │  ├─ OrderDone.tsx         주문 완료 · 상세
│  │  ├─ Login.tsx             로그인 · 비회원 주문 조회
│  │  ├─ Join.tsx              회원가입
│  │  ├─ FindId.tsx            아이디 찾기
│  │  ├─ FindPw.tsx            비밀번호 찾기
│  │  ├─ MyPage.tsx            마이페이지
│  │  ├─ Board.tsx             게시판 목록
│  │  ├─ BoardRead.tsx         글 보기
│  │  ├─ BoardWrite.tsx        글쓰기
│  │  ├─ Search.tsx            검색
│  │  ├─ Lookbook.tsx          룩북
│  │  ├─ About.tsx             브랜드 소개
│  │  └─ NotFound.tsx          없는 주소 안내
│  ├─ components/         공통 부품 11개
│  │  ├─ Layout.tsx · Header.tsx · Footer.tsx   화면 틀 · 헤더 · 푸터
│  │  ├─ ProductCard.tsx · WishButton.tsx       상품 카드 · 하트 버튼
│  │  ├─ Field.tsx · FindHead.tsx               입력칸 · 찾기 탭
│  │  ├─ Steps.tsx · OrderItems.tsx             주문 단계 · 주문 상품 목록
│  │  └─ Toast.tsx · Icons.tsx                  알림 · 아이콘
│  ├─ store/
│  │  ├─ demoStore.ts     장바구니 · 관심상품 · 회원 · 주문 · 게시글 저장소
│  │  ├─ demoStore.test.ts 금액 계산 · 후기 적립 테스트
│  │  └─ toast.ts         알림 상태
│  ├─ data/
│  │  ├─ products.ts      상품 16종 · 예시 후기
│  │  ├─ board.ts         공지 · 예시 Q&A
│  │  ├─ boardPosts.ts    게시판 글 모으기
│  │  └─ types.ts         데이터 타입
│  ├─ lib/
│  │  ├─ format.ts        금액 · 날짜 · 전화번호 형식
│  │  ├─ routes.ts        주소 모음
│  │  ├─ useForm.ts       폼 입력 · 검사
│  │  ├─ useTitle.ts      브라우저 탭 제목
│  │  └─ labels.ts        주문 상태 · 결제 수단 이름
│  └─ styles/             CSS 14개
│     ├─ tokens.css · components.css · layout.css   색상 변수 · 공통 부품 · 헤더/푸터
│     └─ main · list · detail · cart · order · member · mypage · board · search · lookbook · about .css
├─ index.html             앱이 들어갈 기본 HTML
├─ package.json · package-lock.json   사용하는 프로그램 목록
├─ tsconfig.json          TypeScript 설정
├─ vite.config.ts         빌드 설정 (주소 /essaine/, 개발 서버 포트 5520)
├─ README.md              프로젝트 설명
└─ .gitignore             GitHub에 안 올릴 파일 목록
```

`node_modules`(설치된 프로그램), `dist`(빌드 결과물)는 저장소에 올리지 않으며 `npm install`, `npm run build`로 다시 만들어집니다.

## 실행
```
npm install
npm run dev            # 개발 서버 http://localhost:5520/essaine/
npm run build          # dist/ 에 배포용 파일 만들기
npm test               # 금액 계산(상품·할인·쿠폰·적립금) · 후기 적립 테스트
npm run preview:pages  # GitHub Pages처럼 dist 미리 보기 http://localhost:5530/essaine/
```

`main` 브랜치에 올리면 GitHub Actions가 빌드해서 GitHub Pages에 자동으로 올립니다.

## 기술
- React 19 · TypeScript(strict) · React Router 7 · Vite 8
- 상태 관리: 외부 저장소 + `useSyncExternalStore`, 다른 탭과 자동 동기화
- 웹 접근성: 키보드 이동, 스크린리더용 이름, 폼 오류 안내
- 사진: [Unsplash](https://unsplash.com) (상품 사진은 분위기용 예시 이미지)
