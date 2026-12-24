# 달빛랩 · DALBIT LAB

직접 만든 작은 서비스 네 가지를 한곳에 모은 통합 포털입니다. 가입 없이 링크 하나로 바로 쓰는 정적 사이트이며, GitHub Pages로 배포됩니다.

**주소:** https://yougyeom0-blip.github.io/hub/

## 모은 서비스

| 번호 | 서비스 | 링크 | 설명 |
|---|---|---|---|
| 01 | 당신의노래 | https://your-song-app.pages.dev/ | 크리스마스 캐롤·발라드·인디록·시티팝 오리지널 AI 음원 & MP3 저장 (비공개 · 비밀번호 입장) |
| 02 | 경품 레이더 | https://giveaway-radar-app.pages.dev/ | 자동 수집·중복 제거 경품·퀴즈·설문 (비공개 · 비밀번호 입장) |
| 03 | 장바구니털이범 | https://yougyeom0-blip.github.io/jangbaguni/ | 쇼츠 번호별 쿠팡·토스쇼핑 최저가 바로가기 |
| 04 | Sonora | https://yougyeom0-blip.github.io/sound-mixer/ | 7종 백색소음 믹서 & 뽀모도로·수면 타이머 |

## 기능

- **반응형 카드 허브** — 모바일 1열 / 데스크톱 2열, 카드 전체 클릭 시 새 창으로 열림
- **다크·라이트 테마** — 첫 방문에는 기기 설정을 따르고, 토글 선택은 브라우저에 저장
- **즐겨찾기** — 카드의 별을 눌러 표시, 상단 버튼과 탭으로 즐겨찾기만 보기
- **최근 방문** — 마지막 4개를 시간과 함께 보여 주고 지우기 가능
- **검색** — 이름·태그로 즉시 필터링, `/` 키로 검색창 포커스, `Esc`로 초기화
- **접근성** — Skip link, 키보드 포커스 링, `prefers-reduced-motion` 존중

즐겨찾기·최근 방문·테마는 `localStorage`에만 저장되며 서버로 보내지 않습니다.

## 구조

```
index.html    화면과 4개 서비스 카드
styles.css    디자인 토큰(:root 변수)과 반응형 스타일
app.js        SITE 설정, 테마·즐겨찾기·최근 방문·검색
icon.svg      파비콘 · 홈 화면 아이콘
og.png        공유 미리보기 이미지 (og-source.html에서 렌더링)
```

## 이름·색 바꾸기

- 이름: `app.js`의 `SITE = { name, en, tagline }`과 `index.html`의 `<title>`·OG 태그, `<b data-site-name>` 기본 텍스트
- 색: `styles.css`의 `:root`(라이트)와 `html[data-theme="dark"]`(다크) 변수
- 카드 색: 각 `<article class="card">`의 `style="--c:…;--c-soft:…"`

## 배포

`main` 브랜치 루트를 그대로 GitHub Pages(legacy 빌드)로 게시합니다. 별도 빌드 단계가 없습니다.

GitHub App 토큰에는 Pages 관리 권한이 없어(403) Pages 활성화는 저장소 **Settings → Pages → Deploy from a branch → main / (root)** 에서 했습니다. 이후 파일을 push하면 자동으로 다시 빌드됩니다.
