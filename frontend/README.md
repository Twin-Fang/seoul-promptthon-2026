# 서울릿 (SEOULIT) 프론트엔드

Next.js(App Router) 화면 2개: 여행자 화면 `/`, 재단 대시보드 `/dashboard`. API 계약은 `../docs/dev/DEV-SPEC.md` 6절.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000, /api/** 는 Spring(:8080)으로 넘김
npm run build    # 타입 검사 포함
npm run lint
npm test         # 화면 코드 규칙 검사 + 시연 대비 로직(스트림 대체, 세션 보관 등) 검사
```

## 환경변수 (`.env.local`, 예시는 `.env.example`)

| 이름 | 뜻 |
|---|---|
| `BACKEND_ORIGIN` | Spring 주소, 기본 `http://localhost:8080` |
| `NEXT_PUBLIC_STREAM_ORIGIN` | 실시간 단계 스트림만 직접 부를 백엔드 주소. 비우면 같은 출처 프록시 사용(기본). 앞단 프록시가 스트림을 모아서 보내는 환경에서만 설정 |
| `NEXT_PUBLIC_EXAMPLE_VIDEO_URL` | 첫 화면 예시 칩에 넣을 실제 YouTube 쇼츠 주소. 비우면 링크 예시 칩을 숨김 |
| `NEXT_PUBLIC_USE_MOCK_API` | `1` 이면 백엔드 없이 `src/api/mock` 고정 응답 (개발 도구, 기본 꺼짐, 상단에 MOCK DATA 표시) |

## 화면

| 경로 | 내용 |
|---|---|
| `/` | 여행자 화면. `?url=`·`?text=`·`?title=` 로 들어오면 입력을 채우고 바로 찾기 시작(Android 공유 시트, 딥링크) |
| `/r/{shareId}` | 공유된 결과(읽기 전용) |
| `/dashboard` | 재단 대시보드 (비밀번호·로그인 없이 바로 열림). `?weekStart=yyyy-MM-dd` 로 주간 지정 |

## 구조 (`src`)

| 경로 | 내용 |
|---|---|
| `app/` | 라우트 3개, 공통 틀, 웹 앱 매니페스트(`manifest.ts`), 아이콘 |
| `design/tokens.css` | 색·글꼴·글자 크기·간격·반경·움직임 토큰 (서울 스탬프 테마, 라이트·다크) |
| `design/stamp.css` | 장소 도장 모양 (이중 원, 기울기, 인주 얼룩, 누름 움직임) |
| `design/motion.css` | 키프레임, 모달·시트 움직임, 움직임 줄이기 |
| `design/components/` | 장소 도장(`PlaceStamp`), 상태 인장(`StatusSeal`), 각진 버튼, 카드, 배지, 표, 모달·확인 대화상자, 접이식, 단계 표시, 지표 카드, 막대, JSON 보기, QR, 지도 |
| `features/traveler/` | 첫 화면, 입력 폼, 실시간 단계, 장소 카드, 코스, 공유, 공유 결과 화면 |
| `features/dashboard/` | 구역 카드(구역마다 따로 불러옴), 순위표, 근거 영상 패널, 할 일, 주제, 비용, 검색 색인, 엔진 상태, MCP |
| `api/` | Spring 호출(`seoulitApiClient.ts`), 스트림 읽기, 응답 타입, 오류 변환, 모의 응답 |
| `i18n/` | 여행자 화면 문구 (en, ko) |
| `core/` | 표시 포맷, 언어 이름, 세션 보관, 원격 자료 상태, 복사, 화면 전환 |

## 자산

- 앱 아이콘 원본은 `brand/seoulit-app-icon.svg` 하나다. PNG 사본은 `node scripts/generateAppIcons.mjs` 로 만든다(손으로 고치지 않음).
- 글꼴은 npm 자체 호스팅이다(모두 OFL): 본문 Inter(`@fontsource-variable/inter`) + Pretendard(`pretendard`), 제목 Fraunces(`@fontsource-variable/fraunces`) + 고운바탕(`@fontsource/gowun-batang`), 숫자 JetBrains Mono(`@fontsource-variable/jetbrains-mono`).

## 개발용 확인

- 스트림 실패 재현: 개발 서버에서 `/?debugStreamPath=/api/analyses/없는경로` 로 열면 스트림 대신 일반 호출로 넘어가는지 볼 수 있다(운영 빌드에서는 무시).
