# 분석 서버 배포 (AI 서버, Windows)

흐름: `ai/` zip > scp > `install-windows.ps1` 실행 (ffmpeg, venv, NSSM 서비스 `seoulit`, 127.0.0.1:5200)
- 설치 위치: `C:\AI\seoulit`, 로그 `service.log`
- 외부 경로: AI 서버 nginx `/seoulit/analyze`·`/seoulit/health` (suh-project-control `nginx.conf`)
- 인증: AI 서버 공용 `X-API-Key` (다른 서비스와 같은 키). 분석 서버 자체 키 없음 (127.0.0.1 전용). 백엔드는 `backend.env` 의 `TIMELINE_API_KEY` 에 공용 키를 넣음
- 갱신: `ai/` 에서 `zip -r /tmp/seoulit-ai.zip app pyproject.toml` > `C:/AI/seoulit-ai.zip` 으로 scp > 서버에서 스크립트 재실행
- 스크립트 주석은 ASCII 만 (Windows PowerShell 5.1 이 UTF-8 한글을 깨뜨려 줄이 합쳐짐)
