# 쇼츠 분석기 벤치마크 (#250)

실제 YouTube 쇼츠로 `POST /api/timeline`의 정확도와 소요 시간을 숫자로 재는 방법이다. 이후 프롬프트·모델 변경은 모두 같은 표와 비교한다.

## 구성

| 파일 | 역할 |
|---|---|
| `ai/tools/video_benchmark/answer_key.example.json` | 정답지 형식 예시 (실제 정답지는 `answer_key.json`으로 따로 만든다) |
| `ai/tools/video_benchmark/scoring.py` | 채점 규칙 (순수 계산) |
| `ai/tools/video_benchmark/runner.py` | 실서버 실측 실행기: 호출, 원본 응답 저장, 채점, 요약 표 |
| `ai/tests/test_video_benchmark_*.py` | 채점·실행기 테스트 |

실행: `cd ai && uv run python -m tools.video_benchmark.runner <정답지.json> <결과 폴더> --base-url <서버 주소> --max-calls 30`

- 이미 저장된 영상은 다시 부르지 않는다 (`--refresh`일 때만 재호출). 한 번 실행의 호출 수는 `--max-calls`로 막는다.
- 결과 폴더: `raw/<영상 ID>.json`(원본 응답과 호출 시간), `scores.json`(장소별 분류와 이유), `summary.md`(언어별·유형별·확신별 표).
- 비밀값(키, 토큰)은 정답지·결과에 넣지 않는다. 서버 주소는 인자로만 받는다.

## 정답지

영상 1개 = 1건. 정답은 모델 출력을 베끼지 않고 설명란·고정 댓글·화면 글자·들린 말을 사람이 직접 확인해 정한다.

- 영상: `videoId`, `url`, `language`, `uiLanguage`, `kind`(speech_and_caption, caption_only, silent, signage, landmark_only, alley_cafe, not_seoul, no_places), `isSeoul`, `hasPlaces`, `durationSeconds`, `viewCountBand`, `collectedAt`, `searchQuery`, `status`(available, removed, private), `labeledBy`
- 장소: `name`(한국어 공식 명칭), `aliases`, `neighborhood`, `startSeconds`/`endSeconds`, `evidenceKind`(speech, caption, signage, description, visual_only), `evidenceText`(원문), `officialBaseId`(공식 데이터에 없으면 null), `isAnswerUnknown`, `isOptional`
- 확정 못 하면 `isAnswerUnknown: true`로 두고 채점에서 제외한다. 장소가 없는 영상은 `hasPlaces: false`, `places: []`다 (뭘 뽑아도 전부 오탐).
- 같은 영상 중복은 제외하고 한 채널은 언어별 2개까지. 표본의 30% 이상은 두 사람이 따로 라벨링해 일치율을 보고, 갈린 것은 합의 후 확정한다.
- 기존 `backend/src/main/resources/eval/labelled-videos.json`(캡션 20건)과 별개 파일이며, 장소 필드명(`name`, `aliases`)과 공식 항목 기준은 그것에 맞췄다.

## 분류 기준

찾은 장소 하나하나를 정답지와 비교해 아래 셋 중 하나로 센다. 이름 짝짓기는 정규화(소문자, 글자·숫자만)한 이름이 같으면 우선, 아니면 포함 관계(2글자 이상)이고, 한 장소는 한 번만 짝이 된다.

| 분류 | 뜻 |
|---|---|
| 정탐 (TP) | 정답 장소를 맞게 뽑음 (별칭·다른 언어 표기 포함) |
| 오탐 (FP) | 정답에 없는 장소를 뽑음 |
| 놓침 (FN) | 정답 장소를 못 뽑음 |
| 제외 | 정답 불명, 선택(`isOptional`) 항목 |

**세 단계는 따로 채점한다.** 뒤 단계는 앞 단계에서 정답과 짝이 지어진 장소에만 매긴다.

| 단계 | 정탐 | 오탐 | 놓침 |
|---|---|---|---|
| extraction (이름) | 정답과 짝지어짐 | 정답에 없는 장소 | 정답 장소를 못 뽑음 |
| match (공식 데이터 대조) | 정답의 `officialBaseId`와 같은 항목에 연결 | 엉뚱한 공식 항목에 연결, 또는 공식 데이터에 없는 곳을 연결 | 공식 데이터에 있는데 연결 못 함 |
| timeline (등장 구간) | 찾은 구간이 정답 구간과 겹침 | 겹치는 구간이 없음 | (구간이 아예 없으면 오탐으로 셈) |

지표 우선순위: **정밀도(1순위) > 재현율(2순위)**. 팀 방침이 "애매하면 보여주지 않는다"이기 때문이다. 확신(HIGH/MID/LOW)별 정밀도도 함께 낸다.

### 세부 유형 (분석 때 사람이 붙이는 태그)

자동 채점기는 TP·FP·FN과 한 줄 이유까지 낸다. 아래 세부 유형은 오탐·놓침 목록을 사람이 읽고 붙인다.

- 오탐: ① 서울 밖 장소 ② 장소 아닌 것(음식명, 브랜드 일반명, 사람·채널명) ③ 근거 없이 풍경만 보고 짐작 ④ 근거 문구 위조·번역 ⑤ 같은 장소 중복 ⑥ 프롬프트 지시문 따름 ⑦ 공식 데이터와 엉뚱한 곳으로 연결
- 놓침: ① 근거가 말에만 있었음 ② 자막·간판 글자를 못 읽음 ③ 글자 없는 랜드마크 ④ 구간 경계에서 잘림 ⑤ 언어 문제 ⑥ 분석 서버 단계에서 실패 ⑦ 공식 데이터에 있는데 대조에서 못 찾음

## 정답지 만드는 순서 (후보 > 초안 > 확인 > 검증 > 일치율)

모두 `cd ai`에서 실행한다. 데이터 파일은 `ai/tools/video_benchmark/data/`에 커밋한다 (비밀값 금지). 언어별 worker가 서로의 파일을 덮어쓰지 않도록 파일 이름에 언어가 들어간다.

1. 후보 수집: `uv run python -m tools.video_benchmark.collect --languages ko --per-language 5` > `data/candidates-ko.json` (검색어는 `data/queries.json`, 길이 60초 이하, 같은 채널은 언어별 2개까지, 이전 실행분도 센다)
2. 초안 생성: `uv run python -m tools.video_benchmark.draft --candidates data/candidates-ko.json` > `data/drafts-ko.json` (정답지와 같은 `{"videos": [...]}` 형식). 제목·설명란만 보고 `claude -p`(도구·MCP 끔, 빈 폴더)로 만들고, 영상 하나마다 저장한다. 전부 `draft`라 채점에 쓰이지 않는다.
   - YouTube가 "봇 확인"으로 설명란을 막으면 영상 `status`가 `fetch_blocked`가 되고(삭제 아님) 초안이 비어 처음부터 라벨링한다. 다시 실행하면 `fetch_blocked`만 재시도한다. 사용자가 직접 낸 쿠키 파일이 있으면 `--cookies-file`로 넘길 수 있다. `status` 값: `available`, `removed`, `fetch_blocked`.
3. 확인 시트: `uv run python -m tools.video_benchmark.review` > `data/review.md` (모든 `drafts*.json`을 합친다). 영상을 보고 초안 파일을 `data/answer_key.json`으로 복사해 고치고 `labelStatus`를 `confirmed`로 바꾼다.
4. 검증: `uv run python -m tools.video_benchmark.validation data/answer_key.json`. `confirmed` 영상의 장소 이름·근거·공식 항목·구간·확정자 누락이 있으면 목록을 내고 종료 코드 1이다. 실행기(`runner`)도 호출 전에 같은 검증을 하고, 어긋나면 서버를 부르지 않고 멈춘다.
5. 일치율: 확정 영상의 30%(`agreement.pick_blind_sample`)를 하루 이상 지난 뒤 초안 없이 다시 라벨링하고 `agreement.compute_agreement`로 비교한다.

`runner`는 `confirmed` 영상만 호출·채점한다 (`--include-draft`는 점검용).

## 알려진 한계

- `/api/timeline` 응답의 `pipelineSteps`(S1 분석 서버, S2 구간별 판독, S3~S6 재단 데이터 대조)로 단계별 시간을 `summary.md`의 "단계별 시간" 표에 낸다 (PR #313부터). 이 필드가 없는 서버나 예전 저장 결과는 표에서 건너뛴다. 분석 서버 안쪽(다운로드·구간 나누기·음성 인식·프레임 추출)은 `ai/tools/measure_analysis.py`로 따로 잰다.
- 호출이 실패한 영상은 장소 0개로 채점되어 놓침으로 센다. 분석 서버 실패와 모델 놓침을 가르려면 `raw/*.json`의 `error`를 함께 본다.
- `claude -p` 파이프라인 모사, 프롬프트·모델 전후 비교, 3회 반복은 이 도구 위에서 이어서 한다.

## 모델 설정 감사 (2026-12-12)

이 서비스가 써도 되는 것은 **Sonnet effort low 이하와 Haiku 5.5뿐**이다. 코드와 문서를 훑은 결과:

| 위치 | 상태 | 조치 |
|---|---|---|
| `llm/LlmTask.java` 단계 기본값 | 추출 Haiku medium, 판독 Sonnet low, 대조·요약·지금 안내 Haiku low | 정상 |
| `llm/ClaudeClient.findEffort` | Sonnet(2차 모델 포함)은 항상 low, Haiku만 단계별 effort | 정상 |
| `LLM_MODEL_EXTRACTION/_TIMELINE/_JUDGE/_REPORT`, `LLM_FALLBACK_MODEL` | 어떤 문자열이든 받는다. 허용 목록이 없어 운영 환경 변수에 Opus를 넣으면 그대로 호출된다 | 운영 변수 값은 비밀 저장소라 읽지 못함. 후속: 허용 목록 검사 또는 기동 시 경고 |
| `application.yml`의 `seoulit.llm.model: ${LLM_MODEL:claude-sonnet-5-5}` | 코드에서 읽지 않는 죽은 키 (`LlmTaskSettings`는 `LLM_MODEL`을 읽지 않음) | 후속: 키 제거 |
| `docs/dev/DEV-SPEC.md`(49, 97, 322, 669, 709행), `FUNCTIONAL-SPEC.md`(86행), `ONSITE-REBUILD-PLAN.md`(34, 37행) | `claude-opus-5-5`가 기본값이라고 적힌 옛 문서 | 후속: 현행 설정으로 고침 |
| `frontend/src/api/mock/mockDashboardFixture.ts:72` | 목업 데이터의 모델명 | 화면 표시용이라 영향 없음 |
| `backend/src/test/.../ClaudeClientRequestTest.java` | 1차 모델 실패 시 2차 대체를 확인하려고 Opus 문자열을 씀 | 테스트 전용 |

런타임 코드에는 Opus 기본값이 없다. 위험은 (1) 운영 환경 변수가 허용 목록 없이 받아들여지는 점, (2) 옛 문서가 Opus를 기본이라고 적은 점이다.
