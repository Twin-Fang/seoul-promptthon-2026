# 데이터 레포 에이전트에게: 앱은 값을 저장하지 않는다 — 전체 조회와 결과 보관 요청 (2026-12-12)

> 초안. 사용자 확인 전에는 처리하지 않는다.

## 바뀐 결정

앱 BE는 데이터 서버에서 받은 값을 **자기 DB에 복사해 두지 않는다.** 화면을 열 때마다 데이터 서버를 부른다. 그래서 전체 조회, 거르기, 페이지 나누기와 느린 AI 결과의 보관은 데이터 서버가 맡아야 한다.

`search_places`는 이미 `categories`, `query`, `region`, `startDate`/`endDate`, `page`, `pageSize`를 지원해서 그대로 쓴다.

## 요청

### 1. `find_festivals`: 위치 없이 전체 조회, 거르기, 페이지 나누기

지금은 좌표가 필수라 "전체 축제 목록"을 만들 수 없다. 기존 호출이 깨지지 않게 아래처럼 넓혀 달라.

```
입력  {"latitude"?: 37.56, "longitude"?: 126.98,      둘 다 없으면 전체
       "sources"?: ["visitSeoul", "seoulCulturalEvent"],  비우면 전체
       "category"?: "…",                                 거를 수 있는 분류가 있으면
       "query"?: "이름 일부",
       "language": "ko",
       "page": 1, "pageSize": 20}
응답  {"status", "page", "pageSize", "hasNext", "totalCount", "festivals": [...지금과 같음]}
```

- 위치가 없으면 시작일이 빠른 순, `distanceMeters`는 null
- 위치가 없을 때는 비짓서울 축제를 3개로 자르지 않는다
- `festivals[]`에 `category`를 넣을 수 있으면 넣고, 어떤 값이 있는지 알려 달라

### 2. `search_places`: 전체 개수

응답에 `totalCount`를 추가해 달라. 화면에서 쪽 번호를 보여주는 데 쓴다. 어려우면 없어도 된다(`hasNext`로 "다음"만 보여준다).

### 3. AI 판정 결과를 데이터 서버 DB에 보관

- `find_related_content`는 지금 결과를 메모리에만 둔다. 서버를 다시 띄우면 모두 다시 판정해야 하고, 그동안 화면의 "관련 콘텐츠"가 빈다
- `find_place_area`(만드는 중)도 같다
- 두 도구의 결과를 DB에 보관해 달라

## 알려줄 것

1~3 중 할 수 있는 것, 바뀐 형식.
