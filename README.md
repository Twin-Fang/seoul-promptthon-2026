# Seoul Tourism Promptthon 2026

Planning notes for the 2026 Seoul Tourism Promptthon (prompt2026.sto.or.kr).
The rules require core code to be built on site. `backend/` and `frontend/` hold a pre-event demo prototype; whether it can be carried into the event is for the team to check against the rules.

개발계획서 초안과 수정 이력은 [개발계획서 버전 안내](docs/application/README.md)에서 확인합니다.

## 서울릿 (SEOULIT) 시연용 웹

쇼츠 속 서울 장소를 찾아 재단 공식 데이터로 잇습니다. 한 레포에 백엔드와 프론트를 함께 둡니다.

| 폴더 | 내용 | 주소 |
|---|---|---|
| `backend/` | Spring Boot API. 엔진 전체(수집, Claude 추출, 재단 MCP 대조, 도시데이터 결합, 주간 집계, 평가) | http://localhost:8080 |
| `frontend/` | Next.js 화면. 여행자 화면 `/`, 재단 대시보드 `/admin` | http://localhost:3000 |
| `docs/dev/` | [PRD](docs/dev/PRD.md), [ERD](docs/dev/ERD.md), [개발 명세서](docs/dev/DEV-SPEC.md), [운영 안내서](docs/dev/OPERATIONS.md) | |
| `docs/compliance/` | [SBOM, 라이선스 점검, 비밀값 스캔 기록](docs/compliance/README.md) | |
| `scripts/` | `check-licenses.sh` (SBOM 재생성 + 라이선스 점검) | |

### 필요한 것

| 항목 | 버전 | 없으면 |
|---|---|---|
| JDK | 21 | 실행 불가 |
| Node.js | 20 이상 | 실행 불가 |
| Claude API 키 | - | 분석·수집·평가 불가 (화면은 열림) |
| PostgreSQL + pgvector | pgvector 0.5.0 이상 (HNSW 색인) | H2 파일 DB로 실행, 의미 검색(RAG) 꺼짐 |
| 임베딩 서버 | Ollama 호환 `POST {주소}/api/embed` | 키워드 검색만으로 대조 |

### 가장 빠른 실행 (Claude 키만)

```
cd backend && cp .env.example .env    # LLM_API_KEY 입력
./gradlew bootRun                     # http://localhost:8080

cd frontend && npm install && npm run dev   # http://localhost:3000
```

DB를 설정하지 않으면 `backend/data/` 아래 H2 파일로 뜹니다. 키는 `backend/.env`에만 두고 저장소에 올리지 않습니다.

### 환경변수: 백엔드 (`backend/.env`)

| 이름 | 필수 | 기본값 | 뜻 | 비워 두면 |
|---|---|---|---|---|
| `LLM_API_KEY` | 필수 | 없음 | Claude API 키 | 분석 요청이 `LLM_NOT_CONFIGURED`(503) |
| `LLM_MODEL_EXTRACTION`, `_TIMELINE`, `_JUDGE`, `_REPORT` | 선택 | `claude-sonnet-5-5` | 단계별 모델 (예전 `LLM_MODEL`은 읽지 않음) | 단계 기본 모델 사용 |
| `LLM_THINKING_{단계}` | 선택 | 단계별 | `off`면 사고(thinking) 토큰 끔 | 단계 기본값 |
| `LLM_FALLBACK_MODEL` | 선택 | `claude-sonnet-5-5` | 1차 모델 실패 시 1회 시도 (1차와 같으면 Haiku/Sonnet 중 다른 쪽) | 기본 2차 모델 사용 |
| `YOUTUBE_API_KEY` | 선택 | 없음 | YouTube Data API v3 키 | 링크는 제목·채널명만 읽음(oEmbed), YouTube 수집 불가, 샘플 수집은 가능 |
| `SEOUL_OPENAPI_KEY` | 선택 | 없음 | 서울 열린데이터광장 키 | 혼잡 정보가 "예시 데이터"로 표시됨 (광화문·덕수궁 주변만 실제 값) |
| `MCP_SERVER_TOKEN` | 선택 | 없음 | `/mcp` 접근 토큰 | `/mcp`가 인증 없이 열림 |
| `DATA_SERVER_TOKEN` | 필수 | 없음 | 서울릿 데이터 서버 MCP 토큰 | 장소 대조가 실패해 모두 미확인 |
| `DATA_SERVER_URL` | 선택 | `http://suh-project.synology.me:8002/mcp` | 데이터 서버 주소 | 기본 주소 사용 |
| `DATABASE_URL` | 선택 | 없음 | 예: `jdbc:postgresql://host:5432/seoulit` | H2 파일 DB, RAG 꺼짐 |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | 선택 | 없음 | DB 계정 | `DATABASE_URL`과 함께 씀 |
| `EMBEDDING_BASE_URL` | 선택 | 없음 | 임베딩 서버 주소 | 키워드 검색만으로 대조 |
| `EMBEDDING_API_KEY` | 선택 | 없음 | 임베딩 서버 키 (헤더 `X-API-Key`) | 키를 요구하지 않는 서버에서만 비움 |
| `EMBEDDING_MODEL` | 선택 | `embeddinggemma:latest` | 768차원 임베딩 모델 | 기본 모델 사용 |
| `LLM_INPUT_USD_PER_MTOK`, `LLM_OUTPUT_USD_PER_MTOK` | 선택 | `4.0`, `20.0` | 비용 계산 단가 (USD / 백만 토큰) | 기본 단가로 계산 |
| `RETENTION_ENABLED` | 선택 | `true` | 보존 기간 정리 (매일 04:30) | 켜짐 |
| `RETENTION_ANALYSIS_DAYS` | 선택 | `90` | 분석·장소 언급·호출 기록·익명 프로필 보존 일수 | 90일 |
| `RETENTION_ORPHAN_VIDEO_MONTHS` | 선택 | `12` | 분석이 남지 않은 영상 보존 개월 수 | 12개월 |
| `YOUTUBE_VIDEO_COUNT_PER_LANGUAGE` | 선택 | `10` | YouTube 수집 언어별 영상 수 한도 | 10건 |
| `ANALYSIS_CACHE_SECONDS` | 선택 | `604800` (7일) | 같은 영상·본문의 분석 결과를 다시 쓰는 시간 | 7일 (`0`이면 끔) |
| `ANALYSIS_REQUESTS_PER_MINUTE` | 선택 | `20` | 클라이언트별 분당 분석 요청 수 | 20회 |
| `ANALYSIS_LIMIT_PER_CLIENT_HOUR`, `ANALYSIS_LIMIT_PER_DAY` | 선택 | `40`, `500` | 새로 분석하는 건의 상한 (저장 결과는 세지 않음) | 시간당 40, 하루 500 |
| `DUPLICATE_WINDOW_SECONDS` | 선택 | `600` | 같은 클라이언트의 같은 요청을 1번만 세는 시간 | 10분 |

### 환경변수: 프론트 (`frontend/.env.local`)

| 이름 | 기본값 | 뜻 |
|---|---|---|
| `BACKEND_ORIGIN` | `http://localhost:8080` | Next.js가 `/api`, `/mcp` 요청을 넘길 백엔드 주소 |
| `NEXT_PUBLIC_USE_MOCK_API` | 꺼짐 | `1`이면 백엔드 없이 고정 응답 사용 (개발 도구, 시연·배포에서는 쓰지 않음) |
| `NEXT_PUBLIC_STREAM_ORIGIN` | 없음 | 프록시가 실시간 단계 스트림을 모아서 보내는 환경에서만, 스트림을 직접 부를 백엔드 주소 |
| `NEXT_PUBLIC_EXAMPLE_VIDEO_URL` | 없음 | 첫 화면 예시 칩에 넣을 실제 쇼츠 주소 (비우면 링크 예시 칩 숨김) |

### PostgreSQL + pgvector 준비 (의미 검색을 쓸 때)

`vector` 확장은 슈퍼유저만 만들 수 있고, 앱은 확장을 만들지 않습니다. 슈퍼유저로 한 번 실행합니다.

```sql
CREATE ROLE seoulit LOGIN PASSWORD '<비밀번호>';
CREATE DATABASE seoulit OWNER seoulit;
\c seoulit
CREATE EXTENSION IF NOT EXISTS vector;
```

그 뒤 `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`를 넣고 백엔드를 띄우면 테이블과 색인 테이블(`official_place_index`, HNSW)은 앱이 만듭니다. 앱 계정은 전용 계정(`seoulit`)을 쓰고 슈퍼유저 계정을 넣지 않습니다.

### 임베딩 서버

Ollama 호환 API 하나면 됩니다. 요청 `POST {EMBEDDING_BASE_URL}/api/embed`, 본문 `{"model": "...", "input": ["..."]}`, 응답 `{"embeddings": [[...]]}`, 벡터 768차원. 로컬 Ollama라면 `ollama pull embeddinggemma` 뒤 `EMBEDDING_BASE_URL=http://localhost:11434`.

### 처음 실행한 뒤 할 일

1. `backend/.env` 에 `ADMIN_PASSWORD` 를 넣고 `/admin`에서 로그인합니다 (아이디는 `ADMIN_USERNAME`, 비우면 `admin`).
2. (PostgreSQL + 임베딩 서버를 쓸 때) "검색 색인 (RAG)"에서 **색인 다시 만들기**를 누릅니다. 재단 공식 장소를 내려받아 색인하며 몇 분 걸립니다.
3. "수집과 내보내기"에서 **샘플 수집 실행**을 누릅니다. 예시 캡션 12건을 실제 엔진으로 처리해 순위표를 채웁니다 (Claude 호출 비용 발생).
4. (YouTube 키가 있을 때) **YouTube 수집 실행**으로 최근 7일 쇼츠를 모읍니다. 검색 호출은 1회 수집에 최대 9회(할당량 900 단위)입니다.
5. "평가"에서 **정확도 평가 실행**, **명령 주입 점검 실행**으로 엔진을 확인합니다 (각각 Claude 약 40회, 10회).

### 선택 항목이 없을 때 되는 것

| 없는 것 | 되는 것 | 안 되는 것 |
|---|---|---|
| YouTube 키 | 캡션 붙여넣기 분석, 링크의 제목·채널명 읽기, 샘플 수집 | 설명란·태그 읽기, YouTube 수집 |
| 서울 열린데이터 키 | 장소 카드, 코스, 예시 혼잡 값("예시 데이터" 배지) | 실제 혼잡 값 (광화문·덕수궁 주변 제외) |
| PostgreSQL / 임베딩 서버 | 키워드 검색으로 대조 | 의미 검색(RAG), 색인 다시 만들기 |
| MCP 토큰 | `/mcp` 호출 | (보호 없음. 외부 공개 전 토큰 설정) |

### 점검 명령

```
cd backend && ./gradlew test
cd frontend && npx tsc --noEmit && npm run lint && npm test && npm run build
scripts/check-licenses.sh        # SBOM 재생성 + 라이선스 점검 (GPL·AGPL·LGPL이면 실패)
```

저장소 LICENSE 파일은 아직 정하지 않았습니다 (소유자 결정 대기).

팀 결정과 알아낸 사실은 팀 브레인 `gbrain-seoulit`에 함께 쌓습니다. 연결과 사용법은 [팀 브레인 사용 안내](docs/team-brain.md)를 보세요.


---

<!-- AUTO-VERSION-SECTION: DO NOT EDIT MANUALLY -->
## 최신 버전 : v0.17.0 (2026-12-11)

[전체 버전 기록 보기](CHANGELOG.md)
