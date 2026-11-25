<!-- projectops:report -->
# 서울릿 시연용 웹 구현: Spring 단일 백엔드와 Next.js 모노레포

## 개요

쇼츠 링크나 캡션을 넣으면 영상 속 서울 장소를 뽑아 재단 공식 데이터와 대조하고, 주소·운영 시간·지하철 출구·혼잡도를 붙여 보여 주는 여행자 화면과, 외국인이 쇼츠로 보는 서울을 주간으로 모아 보는 재단 대시보드를 만들었습니다. Spring 단일 백엔드(`backend/`)와 Next.js 화면(`frontend/`)을 한 저장소에 두었고, 전부 병합되어 https://seoulit.suhsaechan.kr 에 배포돼 있습니다.

이 코드는 **행사 전에 만든 프로토타입**입니다. 대회 규정상 핵심 코드는 행사 시간에 작성해야 하므로, 본선에서는 이 코드를 리허설과 설계 검증용으로 쓰고 현장에서 다시 만듭니다(`docs/dev/ONSITE-REBUILD-PLAN.md`).

## 흐름

```mermaid
flowchart TD
    A(["쇼츠 링크 또는 캡션"]) --> S1["S1 영상 글 수집<br/>제목, 설명, 썸네일"]
    S1 --> S2["S2 장소와 요약 추출<br/>정해진 JSON, 도구 권한 없음"]
    S2 --> S3["S3 공식 데이터 검색<br/>벡터 + 키워드"]
    S3 --> S4["S4 대조 판정"]
    S4 --> S5["S5 공식 상세 조회<br/>주소, 운영 시간, 지하철, 언어판"]
    S5 --> S6["S6 혼잡도 붙이기"]
    S6 --> R(["여행자 결과 카드<br/>공유 링크, QR, 지도 앱, 코스"])
    S6 --> DB[("분석 결과 저장")]
    Y(["YouTube 주간 수집"]) --> S1
    DB --> S7["S7 주간 집계와 요약"]
    S7 --> D(["재단 대시보드<br/>관심 장소 순위, 할 일, 평가, 엔진 상태"])
    M(["다른 에이전트"]) -->|POST /mcp| S2
    M -->|POST /mcp| S7
```

## 변경 사항

### 커밋
| 커밋 | 내용 |
|---|---|
| `97b3646` | 1차 구현: Spring 엔진(S1~S7)과 Next.js 여행자 화면·재단 대시보드, PRD·ERD·개발 명세서 |
| `a0ac6d1` | 문서: 아키텍처 명세서, 기능명세서, 실사용 시나리오 대안 검토, 2차 확장 계약 |
| `6c709bc` | 2차 구현: RAG 대조, 썸네일 읽기, 실시간 단계 이벤트, 대체 경로, MCP 서버, 공유 링크, 화면 개편 |
| `2eff8ec` | 정답 세트 평가, 명령 주입 검사, MCP 토큰, 보존 기간 삭제, 수집 검색어 개선, Dockerfile, 운영·배포·컴플라이언스 문서 |
| `ce9d891` | projectops 4.119.0 재설치, 배포 워크플로 경로를 `backend`·`frontend` 폴더에 맞춤 |
| `eed55ba` | 서울 스탬프 테마 전면 적용 |

### 하위 이슈
| 이슈 | 내용 | 상태 |
|---|---|---|
| #5 | 재단 공식 장소 벡터 색인과 RAG 대조 | 완료 |
| #6 | 풍부한 JSON 추출, 썸네일 글자 읽기, 실시간 단계 이벤트 | 완료 |
| #7 | 시연 실패 대비 대체 경로 | 완료 |
| #8 | 엔진을 MCP 서버로 열기 | 완료 |
| #9 | 화면 전면 개편 (서울 스탬프 테마) | 완료 |
| #10 | 결과 공유 링크, QR, 공유 시트 진입, 지도 앱 연결 | 완료 |
| #11 | 서울 실시간 도시데이터 인증키 발급 | **열려 있음** |
| #12 | 개발계획서를 Spring 단일 백엔드 구성으로 개정 | **열려 있음** |

### PR
- 작업 브랜치 → develop: #13, #16
- develop → main (릴리스): #14 (v0.1.0), #17
- main → deploy: #15, #18

### 폴더
- `backend/`: Spring 엔진. `analysis`, `extraction`, `matching`, `rag`, `visitseoul`, `citydata`, `video`, `dashboard`, `evaluation`, `mcpserver`, `retention`, `calllog`, `llm`, `common`, `config`
- `frontend/`: Next.js 화면. `src/design`(토큰과 공통 컴포넌트), `src/features/traveler`, `src/features/dashboard`, `src/api`, `src/i18n`
- `docs/dev/`: PRD, ERD, DEV-SPEC, FUNCTIONAL-SPEC, ARCHITECTURE, USAGE-SCENARIOS, OPERATIONS, DEPLOYMENT, ONSITE-REBUILD-PLAN, BUILD-LOG
- `docs/compliance/`: 라이선스 보고서, SBOM, 비밀값 검사 기록

## 주요 구현 내용

- **모델은 글만 읽고, 사실은 코드가 가져옵니다**: 추출과 판정 단계에는 도구 권한이 없고 정해진 JSON만 돌려줍니다. 주소·운영 시간·지하철 출구는 재단 공식 데이터에서 코드가 가져옵니다. 공식 데이터에 없는 장소는 "미확인"으로 두고 주소를 만들지 않습니다.
- **엔진은 하나**: 여행자 화면, 주간 수집, MCP 도구가 같은 분석 엔진을 씁니다.
- **실패해도 멈추지 않고, 숨기지 않습니다**: 외부 연동마다 대체 경로가 있고, 대체 경로로 나온 값에는 표시가 붙습니다(#7).
- **재는 화면을 함께 만들었습니다**: 대시보드에서 정답 세트 평가와 명령 주입 점검을 실행하고 결과를 봅니다.

## 검증 결과

### 배포
| 항목 | 결과 |
|---|---|
| 배포 워크플로 | PROJECT-SPRING-SIMPLE-CICD, PROJECT-REACT-CICD 모두 성공 |
| 공개 주소 | `/`, `/dashboard`, `/manifest.webmanifest` 응답 200 |
| 대시보드 보호 | 비밀번호 필요 상태(`isPasswordRequired: true`), 토큰 없는 대시보드 API는 401 |
| 실제 분석 | 공개 주소에서 캡션 분석 1건: 단계 이벤트 0.1초, 6.9초, 12.1초, 14.4초 도착, 감꽃당·경복궁·인사동 대조(HYBRID), 첫 요청 15.2초 |
| MCP | 공개 주소 `/mcp`의 `tools/list` 응답 확인 |
| 인증서 | Let's Encrypt, 만료 2027-02-23 |

### 측정값
| 항목 | 값 |
|---|---|
| 백엔드 테스트 | 200건 통과 |
| 프론트엔드 | 테스트 31건 통과, 타입 검사·린트·빌드 통과 |
| 벡터 색인 | 공식 장소 8,162건(한국어+영어), 151.7초, embeddinggemma 768차원, PostgreSQL 14 + pgvector 0.8 |
| 추출 정밀도 / 재현율 | 1.0 / 1.0 (29/29) |
| 대조 정확도 | 1.0 (24/24) |
| 대조 재현율 | 0.96 (24/25) |
| 오대조 | 0건. 지어낸 장소 4곳 중 4곳을 미확인으로 둠 |
| 명령 주입 회귀 점검 | 10건 중 10건 통과 |
| YouTube 실제 수집 | 30건 발견, 29건 분석, 13건(44.8%)에서 장소 1곳 이상, 서로 다른 장소 18곳, 7곳 대조, 11곳 미확인 |
| 실제 Shorts 링크 분석 | 7.6초, 썸네일 글자에서 장소 발견 |
| 평균 비용 | 영상 1건당 약 0.032 USD (claude-opus-5-5) |
| pro-judge 채점 (20261125-1744) | 53.1점. 가장 큰 감점은 기능이 아니라 사전 제작 프로토타입 규정 |

정확도 수치는 팀이 직접 쓴 캡션 20건(쉬운 세트)을 1회 실행한 값입니다. 실제 수집 영상에서는 위 수집 결과처럼 훨씬 낮게 나옵니다.

강제 실패 점검은 2차 모델, 키워드 전용 검색, 저장 결과, 고정 문형 요약, 스트림 끊김 5가지를 확인했습니다. 나머지 대체 경로는 단위 테스트로만 확인했습니다.

### 화면

![첫 화면](https://github.com/Twin-Fang/seoul-promptthon-2026/releases/download/qa-evidence/report4_20261125-185535_01-landing-hero-1440.png)

![결과 화면 상단](https://github.com/Twin-Fang/seoul-promptthon-2026/releases/download/qa-evidence/report4_20261125-185538_03-result-top-stepper-band-1440.png)

![재단 대시보드](https://github.com/Twin-Fang/seoul-promptthon-2026/releases/download/qa-evidence/report4_20261125-185548_09-dashboard-top-1440.png)

![대시보드 평가 구역](https://github.com/Twin-Fang/seoul-promptthon-2026/releases/download/qa-evidence/report4_20261125-185552_12-dashboard-evaluation-1440.png)

기능별 화면은 #5 ~ #10의 보고서에 있습니다.

## 주의사항

아직 끝나지 않은 것과 알고 넘어가야 하는 것입니다.

| 항목 | 상태 |
|---|---|
| 대회 규정 | 핵심 코드는 행사 시간에 작성해야 합니다. 지금 코드는 행사 전 프로토타입이라 그대로 제출할 수 없고, 현장 재구축 순서는 `docs/dev/ONSITE-REBUILD-PLAN.md`에 있습니다 |
| 혼잡도 | 서울 실시간 도시데이터 인증키가 없어 광화문 일대 밖은 예시 데이터입니다. 화면에 "예시 데이터" 배지가 붙습니다 (#11 열려 있음) |
| 라이선스 검사 | **실패 상태**입니다. LGPL 2건: hibernate-core(Spring Data JPA 경유), sharp-libvips(Next.js 선택 의존성). 어떻게 할지 결정이 필요합니다 |
| LICENSE 파일 | 아직 고르지 않았습니다 |
| `/mcp` | 공개 주소에서 토큰 없이 열려 있습니다. 토큰 기능은 있으나 값이 설정돼 있지 않습니다 |
| http | `http://` 주소가 https로 넘어가지 않습니다. 프록시 규칙이 리다이렉트 대신 그대로 전달합니다 |
| Android 공유 시트 | 실제 기기에서 확인하지 못했습니다 |
| 개발계획서 | Spring 단일 백엔드 구성으로 아직 개정하지 않았습니다 (#12 열려 있음) |
| 대체 경로 | 5가지만 강제 실패로 확인했고 나머지는 단위 테스트로만 확인했습니다 |

- 대시보드 캡처의 숫자는 그 주에 수집된 영상 전체 기준이라, 위 표의 수집 1회 측정값과 표본이 다릅니다.
- 저장소가 비공개라 첨부 이미지는 본문에서 깨져 보일 수 있습니다. 로그인한 상태에서 이미지 주소를 열면 볼 수 있습니다.
- 문서 위치: 설계와 계약은 `docs/dev/`(PRD, ERD, DEV-SPEC, FUNCTIONAL-SPEC, ARCHITECTURE), 사용 시나리오는 `USAGE-SCENARIOS`, 운영과 배포는 `OPERATIONS`·`DEPLOYMENT`, 만든 과정은 `BUILD-LOG`, 라이선스·SBOM·비밀값 검사는 `docs/compliance/`
