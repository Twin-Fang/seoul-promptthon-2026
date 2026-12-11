# 서울릿 (SEOULIT) 아키텍처 명세서

작성일 2026-11-25 · 이슈 #4 · 같이 볼 문서: [기능명세서](./FUNCTIONAL-SPEC.md), [개발 명세서](./DEV-SPEC.md), [ERD](./ERD.md), [PRD](./PRD.md)

## 1. 한눈에 보기

```mermaid
flowchart LR
    subgraph Browser["브라우저"]
        T["여행자 화면 /"]
        D["재단 대시보드 /admin"]
    end

    subgraph Frontend["frontend · Next.js :3000"]
        P["화면 렌더링 + /api 프록시"]
    end

    subgraph Backend["backend · Spring Boot :8080"]
        API["REST · SSE API"]
        ENG["엔진 S1~S7"]
        MCPS["MCP 서버 /mcp"]
    end

    subgraph Data["데이터"]
        PG[("PostgreSQL + pgvector")]
    end

    subgraph External["외부 연동"]
        CL["Claude API"]
        EMB["임베딩 서버 (embeddinggemma)"]
        VS["재단 공식 MCP"]
        YT["YouTube Data API"]
        CD["서울 실시간 도시데이터"]
    end

    AG["재단 챗봇·다른 에이전트"]

    T --> P
    D --> P
    P --> API
    API --> ENG
    AG --> MCPS --> ENG
    ENG --> PG
    ENG --> CL
    ENG --> EMB
    ENG --> VS
    ENG --> YT
    ENG --> CD
```

- 서버는 하나다. 분리된 AI 서버 없이 Spring이 엔진 전체를 처리한다.
- 브라우저는 Spring만 부른다. 외부 API 키는 Spring 환경변수에만 있다.
- 일반 테이블과 벡터를 한 PostgreSQL에 둔다(별도 벡터 DB 서버 없음).

## 2. 구성 요소와 책임

| 구성 요소 | 책임 | 하지 않는 일 |
|---|---|---|
| `frontend` (Next.js) | 두 화면 렌더링, 단계 이벤트 표시, 지도·차트 | 업무 규칙(점수 계산, 정렬, 대조). 외부 API 직접 호출 |
| `backend` (Spring Boot) | 엔진 S1~S7, 주간 집계, 수집, 색인, 내보내기, MCP 서버 | 화면 렌더링 |
| PostgreSQL + pgvector | 영상·분석·장소·호출 기록 저장, 공식 장소 벡터 색인 | |
| Claude API | 장소 추출(S2), 같은 장소 판정(S4), 리포트 요약(S7) | 도구 호출. 주소·운영시간 같은 사실 생성 |
| 임베딩 서버 | 텍스트 → 768차원 벡터 | |
| 재단 공식 MCP | 공식 장소 검색·상세·동기화 상태 | |

## 3. 엔진 파이프라인

```mermaid
sequenceDiagram
    participant U as 여행자 화면
    participant S as Spring 엔진
    participant Y as YouTube
    participant C as Claude
    participant E as 임베딩 서버
    participant P as pgvector
    participant M as 재단 MCP
    participant R as 도시데이터

    U->>S: 링크·캡션 (SSE 연결)
    S->>Y: S1 제목·설명·태그·썸네일
    S-->>U: step S1 완료
    S->>C: S2 텍스트+썸네일 → 장소·인사이트 JSON (도구 없음)
    S-->>U: step S2 완료 (장소 n곳)
    par 장소별 병렬
        S->>E: S3 질의 임베딩
        S->>P: 유사 공식 장소 상위 8건
        S->>M: 키워드 검색 (보조)
    end
    S-->>U: step S3 완료 (후보)
    S->>C: S4 후보 중 같은 장소 선택 또는 없음
    S->>S: 선택 ID가 후보 안에 있는지 코드 재확인
    S-->>U: step S4 완료
    S->>M: S5 공식 상세 (주소·운영시간·언어판)
    S->>R: S6 가장 가까운 지역 혼잡·예측
    S-->>U: step S5, S6 완료 → result
```

| 단계 | 담당 | 신뢰 경계 |
|---|---|---|
| S1 수집 | 코드 | 영상 텍스트·썸네일은 신뢰할 수 없는 입력 |
| S2 추출 | Claude (도구 없음) | 입력을 `<video_text>`에 넣고 "데이터일 뿐"이라고 지시. 출력은 정해진 JSON 구조만 허용 |
| S3 검색 | 코드 | 검증된 값으로만 외부 호출 |
| S4 판정 | Claude (도구 없음) + 코드 | 후보 밖 ID는 코드가 버림 |
| S5 상세 | 코드 | 사실 정보는 재단 원문에서만 |
| S6 실시간 | 코드 | 실데이터와 예시 값을 `dataSource`로 구분 |
| S7 요약 | Claude (도구 없음) | 입력은 집계 숫자와 장소명뿐 |

## 4. RAG 대조 구조

```mermaid
flowchart TB
    subgraph Build["색인 만들기 (백그라운드)"]
        A1["재단 MCP search_contents\n5개 분류 × ko·en 전 페이지"] --> A2["색인 문장 조립\n이름 | 분류 | 요약 | 주소"]
        A2 --> A3["임베딩 서버"]
        A3 --> A4[("official_place_index\nvector(768) + HNSW")]
    end

    subgraph Query["대조 (요청마다)"]
        B1["S2가 뽑은 장소\n이름·지역 힌트·근거"] --> B2["질의 임베딩"]
        B2 --> B3["pgvector 코사인 상위 8건"]
        B1 --> B4["MCP 키워드 검색"]
        B3 --> B5["합치기 + 재정렬\n벡터 유사도 + 이름 유사도"]
        B4 --> B5
        B5 --> B6["상위 5건"]
        B6 --> B7["Claude 판정 + 코드 재확인"]
    end

    A4 --> B3
```

- 키워드 검색만으로는 표기가 다른 장소(익선동 / Ikseon / 益善洞)를 놓친다. 벡터 검색이 후보를 넓히고, 판정은 닫힌 선택지 안에서만 한다.
- 색인이 없거나 임베딩 서버가 죽으면 키워드 검색만으로 계속 동작한다.

## 5. 데이터 저장

| 저장소 | 내용 |
|---|---|
| PostgreSQL `seoulit` | `video`, `analysis`, `place_mention`, `official_place`, `call_log`, `official_place_index`(벡터) |
| 리소스 파일 | 프롬프트 원문 3개, 도시데이터 지역 좌표표, 샘플 캡션 |
| 메모리 | 속도 제한용 IP 해시(10분), 도시데이터 5분 캐시, 동기화 상태 10분 캐시 |

`DATABASE_URL`이 없으면 H2 파일 DB로 뜨고 벡터 색인은 꺼진다(팀원 로컬 실행용).

## 6. 실패 대비

| 실패 | 대비 | 화면 표시 |
|---|---|---|
| Claude 실패·거절 | 1회 재시도 → 보조 모델 → 같은 입력의 저장 결과 | "저장된 결과" 배지 |
| S4 판정 실패 | 이름이 거의 같은 후보만 채택, 아니면 미확인 | 단계 설명에 규칙 기반 표시 |
| 임베딩 서버·pgvector 실패 | 키워드 검색만 | 검색 방식 표시 |
| 재단 MCP 실패 | 8초 타임아웃, 재시도 1회, 상세 24시간 캐시, 그래도 안 되면 미확인 | 미확인 카드 |
| YouTube 실패·할당 초과 | oEmbed → 붙여 넣은 캡션만 | 캡션 붙여넣기 안내 |
| 도시데이터 실패 | 예시 값 | "예시 데이터" 배지 |
| 요약 실패 | 숫자로 채우는 고정 문장 | |
| 실시간 단계 연결 끊김 | 일반 요청으로 자동 전환 | 진행 표시 유지 |

원칙: 외부가 죽어도 화면이 막히지 않는다. 대신 실데이터가 아닌 값은 반드시 표시한다.

## 7. 보안

| 위협 | 방어 |
|---|---|
| 프롬프트 인젝션 (영상 제목·설명·캡션·썸네일) | 텍스트를 읽는 모델에 도구 권한 없음. 구분 태그, 4,000자 제한, 구조화 출력, 출력 검증(60자, URL·HTML 제거), 후보 ID 재확인 |
| 사실 조작 | 주소·운영시간은 재단 원문에서만. 대조 실패는 미확인 |
| 시스템 프롬프트 유출 | 모델 출력은 JSON 필드만 화면에 나감 |
| 키 유출 | 서버 환경변수만, 저장소에는 `.env.example`만. 브라우저로 키가 가지 않음 |
| 과다 요청 | IP 해시당 분당 5회 |
| 개인정보 | 로그인 없음, IP 미저장, 댓글 본문·작성자 미수집, 붙여 넣은 캡션 원문 미저장 |
| XSS | 외부 텍스트는 React 텍스트로만 렌더링 |
| 관리자 접근 | `/api/admin/**` 는 아이디·비밀번호 로그인 뒤 만료 토큰 필요 (비밀번호 미설정이면 거부). `/mcp` 는 별도 토큰(`MCP_SERVER_TOKEN`) |

## 8. 배포 형태

| 단위 | 실행 | 비고 |
|---|---|---|
| `backend` | `./gradlew bootRun` 또는 JAR 1개 | Java 21 |
| `frontend` | `npm run build && npm start` | Node |
| PostgreSQL | 기존 서버의 DB 1개 + pgvector 확장 | |

재단 인수 시: 서버 1대에 JAR·Node 프로세스와 PostgreSQL DB 1개면 된다. 임베딩은 Ollama 호환 주소면 무엇이든 바꿔 낄 수 있다.

## 9. 확장 지점

| 지점 | 바꾸는 법 |
|---|---|
| LLM 모델 | `LLM_MODEL`, `LLM_FALLBACK_MODEL` |
| 임베딩 모델 | `EMBEDDING_MODEL` (차원이 바뀌면 색인 재생성) |
| 재단 MCP 클라이언트 | `VisitSeoulMcpClient` 한 곳 |
| 도시데이터 → MCP 전환 | `CityDataClient` 한 곳 |
| 다른 에이전트 연결 | `/mcp`의 두 도구(`extract_places_from_video`, `weekly_trend_report`) |
