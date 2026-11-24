# 에이전트 공통 지침 (Codex 등)

Claude Code는 `.claude/rules/*.md`를 자동으로 읽는다. 다른 에이전트(Codex 등)는 작업을 시작할 때 아래 두 파일을 먼저 읽고 똑같이 따른다.

- `.claude/rules/team-brain.md`: 팀 브레인을 언제 읽고, 무엇을 남기고, 무엇을 남기지 않는지
- `.claude/rules/pro-brain.md`: 노트를 기록하는 방법과 설정 위치

요약:
- 팀 지식은 팀 브레인 MCP `gbrain-seoulit`에 있다. 새 작업, "왜/전에 뭐 정했지" 질문, 결정 직전에는 먼저 검색한다.
- 결정과 이유, 바깥에서 확인한 사실, 주의점, 리서치 결론만 남긴다. 세션마다 쓰지 않는다.
- 토큰, 비밀번호, 개인 연락처는 절대 남기지 않는다.
- `gbrain-seoulit`이 연결되어 있지 않으면 사용자에게 연결 안내(`docs/team-brain.md`)를 한 줄로 알린다.
