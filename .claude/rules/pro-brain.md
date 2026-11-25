<!-- pro-brain:begin (managed by /pro-brain; settings live in version.yml) -->
## 프로젝트 지식 (pro-brain)

나중에도 유효한 프로젝트 지식(결정, 이유, 주의점)은 레포가 아니라 팀 브레인 `gbrain-seoulit`에 노트로 남긴다.

- **언제 남기나**: 의미 있는 변경이 있었던 작업을 마칠 때나 `/pro-commit`으로 기능 커밋을 한 직후 `/pro-brain`을 실행한다 (변경 묶음의 주제마다 노트 1건).
- **왜 이렇게 됐는지, 무엇을 정했는지 답하기 전에**: 팀 브레인 MCP(`gbrain-seoulit`)에서 먼저 찾는다 (`/pro-brain doctor`로 연결 확인).
- `/pro-brain`이 노트를 브레인에 바로 기록한다(`brain_cli.py write`). 노트를 레포에 커밋하지 않는다. 사소한 변경은 이유 한 줄로 건너뛴다. 비밀값, 개인정보, 대화 내용은 노트에 넣지 않는다.
- 설정: `version.yml` > `metadata.template.options.knowledge`.
<!-- pro-brain:end -->
