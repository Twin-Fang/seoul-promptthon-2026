# 서울릿 (SEOULIT) 프론트엔드

Next.js(App Router) 화면 2개: 여행자 화면 `/`, 재단 대시보드 `/dashboard`. API 계약은 `../docs/dev/DEV-SPEC.md` 6절.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000, /api/** 는 Spring(:8080)으로 넘김
npm run build    # 타입 검사 포함
npm run lint
npm test         # 화면 코드 규칙 검사 (색 값·fetch·dangerouslySetInnerHTML·임의 픽셀 금지)
```

## 환경변수 (`.env.local`, 예시는 `.env.example`)

| 이름 | 뜻 |
|---|---|
| `BACKEND_ORIGIN` | Spring 주소, 기본 `http://localhost:8080` |
| `NEXT_PUBLIC_USE_MOCK_API` | `1` 이면 백엔드 없이 `src/api/mock` 고정 응답 (개발 도구, 기본 꺼짐, 상단에 MOCK DATA 표시) |

## 구조 (`src`)

| 경로 | 내용 |
|---|---|
| `app/` | 라우트 2개와 공통 틀 |
| `design/tokens.css` | 색·글자 크기·간격·반경·그림자 토큰 (라이트·다크) |
| `design/components/` | 버튼, 카드, 배지, 표, 서랍, 상태 표시, 차트, 지도 |
| `features/traveler/` | 입력 폼, 진행 표시, 장소 카드, 코스, 처리 과정 |
| `features/dashboard/` | 주간 머리, 순위표, 근거 영상 서랍, 할 일, 수집, 엔진 상태 |
| `api/` | Spring 호출 한 곳(`seoulitApiClient.ts`), 응답 타입, 오류 변환, 모의 응답 |
| `i18n/` | 여행자 화면 문구 (en, ko) |
| `core/` | 표시 포맷, 언어 이름, 안전한 외부 링크, 파일 내려받기 |
