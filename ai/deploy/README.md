# 분석 서버 배포 (AI 서버, Windows)

흐름: `ai/` zip > scp > `install-windows.ps1` 실행 (ffmpeg, venv, NSSM 서비스 `seoulit-timeline`, 127.0.0.1:5200)
- 외부 경로: AI 서버 nginx `/seoulit/analyze`·`/seoulit/health` (suh-project-control `nginx.conf`, 이슈 #256)
- 인증: 분석 서버 자체 `X-API-Key` (서버 `C:\AI\seoulit-timeline\api-key.txt`), 백엔드는 `backend.env` 의 `TIMELINE_API_KEY`
- 갱신: `ai/` 에서 `zip -r /tmp/seoulit-ai.zip app pyproject.toml` > `C:/AI/seoulit-ai.zip` 으로 scp > 서버에서 스크립트 재실행
- 스크립트 주석은 ASCII 만 (Windows PowerShell 5.1 이 UTF-8 한글을 깨뜨려 줄이 합쳐짐)
