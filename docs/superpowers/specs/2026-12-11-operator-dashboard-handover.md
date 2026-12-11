# 앱 레포 에이전트에게: 재단 운영자 화면 작업 전달 (2026-12-11)

SEOULIT 운영자 화면(`/admin`)을 재단 담당자의 "할 일" 중심으로 바꾸려고 한다. 데이터 쪽에서 사용자와 합의한 내용이다. 화면 구성은 여기서 정해도 되지만 아래 결정과 기준은 바꾸지 않는다.

## 시작 전에

- 아래 조사는 `origin/develop` 기준이다. 로컬 `main`은 뒤처져 있으니 최신을 받고 작업한다.
- 데이터 쪽 설계 문서: `/Users/chuseok22/Workspace/contests/seoul-promptthon/seoul-promptthon-2026-data/docs/superpowers/specs/2026-12-11-operator-data-design.md`

## 지금 화면의 상태 (origin/develop, 2026-12-11 22시 기준으로 조사)

- `/admin`에 "할 일"(`PlaceTodoLists.tsx`: 자동 대조 실패 목록, 언어판 없는 인기 장소)이 이미 있다.
- 내려받기(CSV, Markdown)도 이미 있다.
- 샘플 영상(`sample-videos.json`)의 장소가 순위와 할 일에 섞인다.
- 관심 점수는 `InterestScoreCalculator.java`, 집계는 주 단위(`WeeklyReportService.java`)다.

## 만들 것

### 1. 할 일 목록 (맨 위에)

| 목록 | 올리는 조건 | 담당자에게 보여줄 것 |
|---|---|---|
| 새로 만들 콘텐츠 | 실제로 있는 것이 확인됐고 비짓서울에 없음 | 장소, 조회수, 영상 언어, 근거 영상, 관련 비짓서울 콘텐츠와 이유 |
| 확인 필요 | 어디에서도 찾지 못한 이름 | 이름, 근거 영상 |
| 번역 보강 | 비짓서울에 있지만 빠진 언어가 있음 (ko, en, ja, zh-CN, zh-TW, ru, ms) | 빠진 언어, 언어 필터 |
| 정보가 오래된 곳 | 비짓서울 마지막 수정이 1년 넘음 | 마지막 수정일 |

- 각 항목에 **왜 올라왔는지**를 글로 적는다.
- AI가 "같은 곳"이라고 판정해도 자동으로 빼지 않는다. "비짓서울에 있는 것 같음, 확인해 주세요"로 보여주고 담당자가 판단한다.
- 처리 상태 저장 기능은 만들지 않는다. 보기와 내려받기까지.

### 2. 뜨는 지역

- 최근 3개월 영상 기준
- 쇼츠 비율 = 그 곳이 나온 영상 수 ÷ 전체 영상 수
- 방문율 = 2025 서울관광 실태조사(서울관광재단, 외국인 6,067명)의 장소별 방문율
- **떠오르는 곳 = 영상 3개 이상 그리고 쇼츠 비율 ≥ 방문율 × 2**
- 조사에 없는 곳은 "실태조사에 없는 지역"으로 따로 묶는다
- 기준 문장과 두 비율, 배수를 화면에 보여준다. 3과 2는 나중에 바꿀 수 있게 둔다
- 집계는 BE가 하고, 방문율과 장소 위치는 데이터 서버가 준다

### 3. 비짓서울 웹훅 받기 (BE)

재단이 콘텐츠를 등록·수정·삭제하면 알려주는 기능이다. 문서: https://api.visitseoul.net/apiinfo/apiovr/view/10

- 우리 서버에 HTTPS POST 주소가 있어야 한다. `Content-Type: application/json`
- 요청 헤더에 `VISITSEOUL-API-KEY`가 온다. 우리 키와 다르면 거절한다
- 5초 안에 HTTP 200과 `{"code":200}`을 돌려준다. 재시도는 없다
- 본문: `{"12345": [{"cid": "KOPsrn1p5", "type": "PUBLISH", "date": 1742397384000}]}` (`type`은 PUBLISH / UPDATE / UNPUBLISH, `date`는 밀리초)
- 받은 뒤 할 일: 운영자 화면 "비짓서울 새 소식"에 표시하고, 같은 이름의 할 일에 "등록됨"을 붙인다. 데이터 서버 데이터는 갱신하지 않는다
- 제목이 필요하면 `POST https://api-call.visitseoul.net/api/v1/contents/info` `{"cid": "..."}`. 헤더에 키와 `Origin`·`Referer: https://seoulit.suhsaechan.kr`가 필요하다. 동시에 여러 건 부르지 않는다
- 등록은 사용자가 마이페이지(Webhook 관리)에서 한다. 계정당 주소 1개. test 버튼이 있다
- 키는 사용자에게 받아 환경변수로 넣는다. 코드에 쓰지 않는다

### 4. 샘플 데이터 제외

순위, 할 일, 뜨는 지역에서 샘플 영상을 뺀다.

## 확인해야 할 것

- "새로 만들 콘텐츠"와 "확인 필요"를 나누려면 장소가 실재 확인됐는지가 저장돼야 한다. 지금 `AnalysisResponse.toStorableResponse()`는 인허가·지도로만 확인된 장소의 확인 정보를 저장하지 않는다. 지도 값(좌표 등)은 저장하지 않더라도 **"확인됨" 여부**는 남겨야 한다

## 데이터 서버에서 받을 것 (아직 없음)

아직 배포 전이지만 **아래 형식으로 만든다.** 이 형식을 기준으로 먼저 작업해도 된다(데이터 서버 MCP, 호출 방식은 기존과 같다). 배포되면 팀 브레인에 알린다.

```
check_visit_seoul   (장소가 비짓서울에 있는지. 한 번에 최대 20곳)
  입력  {"places": [{"key": "아무 식별자", "names": ["광장시장", "Gwangjang Market"]}]}
  응답  {"results": [{"key", "status": "found"|"notFound",
          "content": {"id", "title", "url"|null, "languages": ["ko","en"],
                      "missingLanguages": ["ja", ...], "lastUpdatedOn": "YYYY-MM-DD"|null,
                      "isOutdated": true|false} | null}]}

get_visit_rates     (뜨는 지역용. 입력 없음)
  응답  {"source", "sourceUrl", "sampleSize": 6067,
         "places": [{"name", "district", "visitRate": 75.8, "latitude", "longitude", "radiusMeters"}]}
  영상 속 장소를 radiusMeters 안의 곳에 넣어 세는 것은 BE가 한다.
  51곳이다(조사의 "기타"는 뺀다). 원이 겹치므로 여러 곳에 들면 중심이 가장 가까운 한 곳에만 센다.
  district는 구 이름이 아니라 조사의 권역 이름이다.

find_festivals      (관광객 화면. 3개월 안의 축제·행사)
  입력  {"latitude", "longitude", "language": "ko", "limit": 10}
  응답  {"status": "ok"|"notFound"|"unavailable",
         "festivals": [{"source": "visitSeoul"|"seoulCulturalEvent", "id", "title",
                        "startsOn", "endsOn", "latitude", "longitude", "distanceMeters", "imageUrl", "url"}]}
  비짓서울 축제가 최대 3개 먼저 오고 나머지는 서울시 문화행사(거리순)다. 비짓서울 축제의 url은 null이다.

find_related_content (AI 판정. 처음 부르면 pending일 수 있다. 잠시 뒤 다시 부른다)
  입력  {"name": "광장시장 순희네 빈대떡"}
  응답  {"status": "ok"|"notFound"|"pending"|"unavailable",
         "items": [{"id", "title", "relation": "same"|"related", "reason", "url"|null}]}
```

호출할 때 지킬 것:

- `check_visit_seoul`의 `names`에는 한국어, 영어, 영상 속 원문 이름을 **모두** 넣는다.
- `notFound`는 "비짓서울에 없다고 확정"이 아니다. 표기가 다르면 못 찾는다(예: "N서울타워"의 비짓서울 제목은 "남산서울타워"). `find_related_content` 결과와 함께 보여준다.
- `find_related_content`는 실패해도 **재시도하지 않는다**(지금 BE 클라이언트는 기본 1회 재시도한다). `pending`이면 잠시 뒤 다시 부른다.

- 장소가 비짓서울에 있는지, 언어판 목록, 마지막 수정일
- 관련 비짓서울 콘텐츠와 판정 이유 (AI 판정은 수십 초 걸려 요청 중에 기다릴 수 없다)
- 실태조사 장소 52곳의 방문율과 위치
- 좌표 근처에서 3개월 안에 열리는 축제·행사 (관광객 화면). 비짓서울 축제와 서울시 문화행사를 둘 다 쓴다. 각 항목에 출처를 보여준다

## 하지 않는 것

AI 콘텐츠 초안 작성, 할 일 상태 저장, 시연용 구성.
