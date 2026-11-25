# Seoul Tourism Promptthon 2026

Planning notes for the 2026 Seoul Tourism Promptthon (prompt2026.sto.or.kr).
The rules require core code to be built on site. `backend/` and `frontend/` hold a pre-event demo prototype; whether it can be carried into the event is for the team to check against the rules.

개발계획서 초안과 수정 이력은 [개발계획서 버전 안내](docs/application/README.md)에서 확인합니다.

## 서울릿 (SEOULIT) 시연용 웹

쇼츠 속 서울 장소를 찾아 재단 공식 데이터로 잇습니다. 한 레포에 백엔드와 프론트를 함께 둡니다.

| 폴더 | 내용 | 주소 |
|---|---|---|
| `backend/` | Spring Boot API. 엔진 전체(수집, Claude 추출, 재단 MCP 대조, 도시데이터 결합, 주간 집계) | http://localhost:8080 |
| `frontend/` | Next.js 화면. 여행자 화면 `/`, 재단 대시보드 `/dashboard` | http://localhost:3000 |
| `docs/dev/` | [PRD](docs/dev/PRD.md), [ERD](docs/dev/ERD.md), [개발 명세서](docs/dev/DEV-SPEC.md) | |

실행:

```
cd backend && cp .env.example .env    # LLM_API_KEY 입력 (필수)
./gradlew bootRun

cd frontend && npm install && npm run dev
```

키는 `backend/.env`에만 두고 저장소에 올리지 않습니다. `YOUTUBE_API_KEY`와 `SEOUL_OPENAPI_KEY`는 없어도 실행되며, 없는 정보는 화면에 "정보 없음"으로 표시됩니다.

팀 결정과 알아낸 사실은 팀 브레인 `gbrain-seoulit`에 함께 쌓습니다. 연결과 사용법은 [팀 브레인 사용 안내](docs/team-brain.md)를 보세요.


---

<!-- AUTO-VERSION-SECTION: DO NOT EDIT MANUALLY -->
## 최신 버전 : v0.0.1

[전체 버전 기록 보기](CHANGELOG.md)
