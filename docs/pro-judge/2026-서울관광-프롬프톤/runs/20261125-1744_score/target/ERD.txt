# 서울릿 (SEOULIT) ERD

작성일 2026-11-25 · 저장소: PostgreSQL 14 + pgvector 0.8 (전용 DB `seoulit`). `DATABASE_URL`이 없으면 H2 파일 DB로 뜨고 벡터 색인은 꺼짐 · 접근: Spring Data JPA

주간 집계는 테이블로 두지 않고 조회할 때 계산한다. 도시데이터 지역 목록은 DB가 아니라 `backend/src/main/resources/citydata/city-areas.json`에 둔다.

## 관계도

```mermaid
erDiagram
    VIDEO ||--o{ ANALYSIS : "분석됨"
    ANALYSIS ||--o{ PLACE_MENTION : "추출"
    OFFICIAL_PLACE ||--o{ PLACE_MENTION : "대조"
    ANALYSIS ||--o{ CALL_LOG : "호출 기록"

    VIDEO {
        bigint id PK
        varchar platform "YOUTUBE, INSTAGRAM_CAPTION"
        varchar external_video_id UK "YouTube 영상 ID 또는 캡션 해시"
        varchar url
        varchar title
        varchar channel_title
        varchar thumbnail_url
        varchar content_language "en, ja, zh 등"
        bigint view_count
        bigint like_count
        bigint comment_count
        timestamp published_at
        varchar source "SUBMITTED, COLLECTED, SAMPLE"
        timestamp created_at
    }

    ANALYSIS {
        bigint id PK
        bigint video_id FK
        varchar ui_language "en, ko"
        varchar status "SUCCEEDED, NO_PLACE, FAILED"
        boolean has_suspicious_instruction
        boolean is_submitted_by_traveler
        int elapsed_milliseconds
        varchar share_id UK "공유 주소용 임의 문자열"
        varchar input_key "같은 입력 판별용 해시"
        varchar retrieval_mode "HYBRID, KEYWORD_ONLY"
        text insight_json "영상 요약·주제·음식·팁"
        text response_json "저장 결과(대체 경로·공유용)"
        timestamp created_at
    }

    OFFICIAL_PLACE_INDEX {
        varchar content_id PK "재단 콘텐츠 ID(언어판별)"
        varchar base_id
        varchar language "ko, en"
        varchar category_group
        varchar title
        text summary
        varchar address
        double latitude
        double longitude
        vector embedding "768차원, 코사인 HNSW"
        timestamp indexed_at
    }

    PLACE_MENTION {
        bigint id PK
        bigint analysis_id FK
        bigint official_place_id FK "미확인이면 null"
        varchar name_original
        varchar name_ko
        varchar name_en
        varchar category "attraction, restaurant, shopping, festival, accommodation"
        varchar area_hint
        varchar evidence "근거 구절 80자"
        varchar confidence "high, mid, low"
        varchar match_status "MATCHED, UNVERIFIED"
        varchar place_key "집계 키: 공식 base_id 또는 정규화한 이름"
        boolean is_marked_mismatch "실무자 오매칭 표시"
    }

    OFFICIAL_PLACE {
        bigint id PK
        varchar base_id UK "재단 데이터 공통 ID"
        varchar category_group
        varchar title_ko
        varchar title_en
        varchar address
        double latitude
        double longitude
        varchar available_languages "쉼표 구분"
        varchar missing_languages "쉼표 구분"
        clob detail_json_by_language "언어별 상세 원문 캐시"
        timestamp source_fetched_at "재단 동기화 시각"
        timestamp cached_at "24시간 캐시 기준"
    }

    CALL_LOG {
        bigint id PK
        bigint analysis_id FK "수집·리포트 호출은 null"
        varchar pipeline_step "S1 ~ S7"
        varchar target "YOUTUBE, LLM, VISIT_SEOUL_MCP, CITYDATA, EMBEDDING, FALLBACK"
        varchar operation "videos.list, search_contents 등"
        int duration_milliseconds
        int result_count
        int input_tokens
        int output_tokens
        boolean is_success
        varchar error_message
        timestamp created_at
    }
```

## 테이블 설명

| 테이블 | 한 줄 설명 | 주의 |
|---|---|---|
| `video` | 분석 대상 영상 1건 | 설명란·캡션 원문은 저장하지 않는다. 공개 지표(조회·좋아요·댓글 수)만 둔다 |
| `analysis` | 엔진 실행 1회 | 여행자가 직접 넣은 건은 `is_submitted_by_traveler = true` (방문 의도 신호) |
| `place_mention` | 한 번의 분석에서 뽑힌 장소 1건 | 주소 같은 사실 정보는 두지 않는다. 사실은 `official_place`에만 있다 |
| `official_place` | 재단 MCP 상세 결과 캐시 | `missing_languages`가 언어 공백 목록의 원천이다 |
| `official_place_index` | 재단 공식 장소 벡터 색인 (8,162건: ko·en) | 관계 없는 독립 테이블. 재단 MCP에서 내려받아 임베딩 서버로 벡터화. JPA가 아니라 SQL로 만든다 |
| `call_log` | 외부 호출 1건 | "실제 호출"의 근거. 엔진 상태 화면과 비용 계산에 쓴다 |

## 집계 규칙

- **집계 키(`place_key`)**: 대조에 성공하면 `official:{base_id}`, 실패하면 `name:{소문자·공백 제거한 이름}`.
- **주간 범위**: `analysis.created_at`이 해당 주 월요일 00:00 ~ 다음 주 월요일 00:00 (Asia/Seoul).
- **제외**: `is_marked_mismatch = true`인 장소 언급은 집계에서 뺀다.
- **관심점수** (영상 1개당, 장소별로 합산):

```
영상 점수 = ln(1 + 조회수) + 0.5 × ln(1 + 좋아요 수) + 0.5 × ln(1 + 댓글 수)
           + (여행자가 직접 넣은 영상이면 3.0)
```

  가중치는 `application.yml`의 `seoulit.interest-score`에서 바꾼다. 계산식은 대시보드에 그대로 표시한다.

## 보관

| 데이터 | 보관 |
|---|---|
| 제출 기록(`analysis`) | 90일 |
| 영상 메타데이터(`video`) | 12개월 |
| 붙여 넣은 캡션 원문 | 저장하지 않음 (결과 JSON만 `analysis.response_json`에 보관) |
| IP | 저장하지 않음 (속도 제한용 해시를 메모리에 10분) |

시연 범위에서는 보관 기간 삭제 작업을 만들지 않는다.
