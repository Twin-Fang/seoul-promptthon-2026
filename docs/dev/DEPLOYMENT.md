# 서울릿 배포 안내 (Synology NAS)

`deploy` 브랜치에 push 되면 백엔드(Spring)와 프론트(Next.js)가 각각 Docker 이미지로 빌드되어 NAS에 올라간다.
배포 도구는 projectops 템플릿(v4.119.0)의 워크플로 두 개다.

| 대상 | 워크플로 | 실행 조건 |
|---|---|---|
| 백엔드 | `.github/workflows/PROJECT-SPRING-SIMPLE-CICD.yaml` | `deploy` push 중 `backend/**` 변경, 또는 수동 실행 |
| 프론트 | `.github/workflows/PROJECT-REACT-CICD.yaml` | `deploy` push 중 `frontend/**` 변경, 또는 수동 실행 |

## 1. 서버 구성

```
브라우저
  │ https://seoulit.suhsaechan.kr  (DSM 역방향 프록시, Let's Encrypt)
  ▼
NAS 호스트 :3011 ──▶ 컨테이너 seoul-promptthon-2026-front-deploy (Next.js :3000)
                        │ /api/*, /mcp  →  http://172.17.0.1:8097  (빌드할 때 굳는 주소)
                        ▼
NAS 호스트 :8097 ──▶ 컨테이너 seoul-promptthon-2026 (Spring :8080)
                        │ jdbc:postgresql://172.17.0.1:5430/seoulit
                        ▼
                     컨테이너 postgres (호스트 :5430, pgvector, 기존 공용 DB)
```

| 항목 | 값 |
|---|---|
| 서버 | `suh-project.synology.me`, SSH 포트 2022, docker 는 sudo |
| 백엔드 컨테이너 / 이미지 | `seoul-promptthon-2026` / `{DOCKERHUB_USERNAME}/seoul-promptthon-2026:deploy` |
| 프론트 컨테이너 / 이미지 | `seoul-promptthon-2026-front-deploy` / `{DOCKERHUB_USERNAME}/seoul-promptthon-2026-front-container:deploy` |
| 호스트 포트 | 백엔드 8097, 프론트 3011 |
| 네트워크 | 두 컨테이너 모두 docker 기본 bridge (템플릿 고정). 서로와 DB는 bridge 게이트웨이 `172.17.0.1` 의 호스트 포트로 접근 |
| 서버 폴더 | `/volume1/projects/seoul-promptthon-2026` → 백엔드 컨테이너의 `/mnt/seoul-promptthon-2026` |
| 공개 주소 | `https://seoulit.suhsaechan.kr` 하나 (프론트). 백엔드는 공개 주소 없음, `/api/*` 와 `/mcp` 는 프론트가 넘김 |
| 재시작 정책 | `unless-stopped` (NAS 재부팅 후 자동 복구) |

- 백엔드 포트 8097 은 호스트 전체 주소로 열린다 (템플릿 고정). 공유기가 그 포트를 밖으로 넘기지 않는 한 외부에서는 닿지 않는다.
- `172.17.0.1` 과 `suh-project.synology.me` 둘 다 NAS 컨테이너 안에서 DB(5430)에 닿는 것을 확인했다. 공인 주소·DDNS에 기대지 않도록 `172.17.0.1` 을 쓴다.

## 2. 설정이 들어가는 경로

이미지는 Docker Hub 공개 저장소에 올라가므로 **이미지 안에 비밀값을 넣지 않는다.**

| 무엇 | 어디에 | 언제 적용 |
|---|---|---|
| 백엔드 비밀값 (API 키, DB 접속, MCP 토큰) | NAS `/volume1/projects/seoul-promptthon-2026/backend.env` (소유 10001, 권한 400) | 컨테이너 시작할 때 |
| 백엔드 운영 설정 (비밀 아님) | Secret `APPLICATION_PROD_YML` → jar 안 `application-prod.yml` | 빌드할 때 |
| 프론트 빌드 값 | Secret `ENV_FILE` → `frontend/.env` | 빌드할 때 |

`APPLICATION_PROD_YML` 내용 (비밀값 없음, 여기 적힌 것이 전부):

```yaml
spring:
  config:
    import: file:/mnt/seoul-promptthon-2026/backend.env[.properties]
seoulit:
  web:
    allowed-origin: https://seoulit.suhsaechan.kr
```

- 워크플로가 컨테이너를 `SPRING_PROFILES_ACTIVE=prod` 로 띄우므로 위 파일이 읽히고, 그 파일이 서버의 `backend.env` 를 불러온다.
- `backend.env` 가 없거나 읽을 수 없으면 백엔드가 기동에 실패하고, 워크플로가 이전 이미지로 되돌린다 (H2로 조용히 뜨는 사고 방지).
- `backend.env` 의 키는 `backend/.env.example` 과 같다. 운영 값 차이: `DATABASE_URL=jdbc:postgresql://172.17.0.1:5430/seoulit`. 관리자 화면 로그인은 `ADMIN_USERNAME`(비우면 `admin`)과 `ADMIN_PASSWORD` 를 읽는다. `ADMIN_PASSWORD` 가 없으면 관리자 기능은 전부 거부된다. `ADMIN_PASSWORD_REQUIRED` 줄은 읽지 않는다.
- `ENV_FILE` 내용: `BACKEND_ORIGIN=http://172.17.0.1:8097`, `NEXT_PUBLIC_EXAMPLE_VIDEO_URL=...`. 둘 다 빌드 결과에 굳으므로 바꾸면 프론트를 다시 배포해야 한다.

## 3. GitHub Secrets (이름만)

| 이름 | 쓰는 곳 | 뜻 |
|---|---|---|
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | 둘 다 | 이미지 push·pull |
| `SERVER_HOST`, `SERVER_USER`, `SERVER_PASSWORD` | 둘 다 | NAS SSH 접속과 sudo |
| `APPLICATION_PROD_YML` | 백엔드 | 2절의 운영 설정 |
| `ENV_FILE` | 프론트 | 2절의 빌드 값 |
| `PROJECT_DEPLOY_PORT` | 프론트 | 호스트 포트 (3011) |
| `_GITHUB_PAT_TOKEN` | 릴리스 자동화 | 조직 Secret 으로 이미 있음 |

백엔드 호스트 포트(8097), 볼륨 경로, 헬스체크는 Secret 이 아니라 Spring 워크플로의 `env` 에 있다.

## 4. 서버에서 사람이 관리하는 것

| 항목 | 방법 |
|---|---|
| `backend.env` 값 변경 | NAS에서 파일 수정 (sudo) 후 `sudo docker restart seoul-promptthon-2026`. 재배포는 필요 없음 |
| `backend.env` 소유·권한 | 컨테이너 실행 계정 번호 10001 (`backend/Dockerfile` 의 `APPLICATION_USER_ID`) 소유, 권한 400. 새로 만들면 `chown 10001:10001`, `chmod 400` |
| 도메인·인증서 | 5절. 한 번만 설정, Let's Encrypt 갱신은 DSM이 자동 |

NAS의 docker 는 PATH에 없다: `/var/packages/ContainerManager/target/usr/bin/docker`.

## 5. 공개 주소 연결 (한 번만)

순서 고정: DNS → 역방향 프록시 → 인증서. 인증서는 DNS가 퍼진 뒤에만 발급된다.

1. **DNS (Cloudflare, `suhsaechan.kr`)**: `CNAME` `seoulit` → `suh-project.synology.me`, Proxy status `DNS only`, TTL Auto.
   - `*.suhsaechan.kr` 와일드카드가 없어 레코드를 새로 만들어야 한다.
   - `DNS only` 여야 한다: 기존 서비스와 같은 방식이고, Cloudflare 프록시를 켜면 실시간 단계 스트림(SSE)이 모여서 올 수 있다.
2. **DSM 역방향 프록시** (제어판 > 로그인 포털 > 고급 > 역방향 프록시) 규칙 2개:
   - `seoulit-front 443→3011`: 소스 `HTTPS seoulit.suhsaechan.kr:443` (HSTS 켬) → 대상 `HTTP localhost:3011`. 고급 설정의 프록시 연결·전송·읽기 제한 시간을 모두 `300` 초로 (수집 실행이 1분 넘게 걸림, 프론트 프록시 한도와 같은 값).
   - `seoulit-front 80→443`: 소스 `HTTP seoulit.suhsaechan.kr:80` → 대상 `HTTPS seoulit.suhsaechan.kr:443`.
   - WebSocket 을 쓰지 않으므로 사용자 지정 머리글은 필요 없다.
3. **인증서** (제어판 > 보안 > 인증서): Let's Encrypt 로 `seoulit.suhsaechan.kr` 발급 → 설정에서 위 443 규칙에 연결. 같은 도메인은 168시간에 5회까지만 발급된다.

연결 후 확인: `https://seoulit.suhsaechan.kr/api/admin/auth-status` 가 `{"isPasswordRequired":true}` (항상 같은 값, 상태 확인용).

## 6. 배포 흐름

브랜치 3단: 작업 브랜치 → `develop` → `main` → `deploy`.

1. 작업 브랜치를 `develop` 에 합친다 (PR).
2. `/pro-changelog-deploy` 로 `develop` → `main` 릴리스 PR 을 만든다. 자동 머지되고 버전이 올라간다. 이 단계는 서버에 배포하지 않는다.
3. `main` → `deploy` PR 을 만들어 머지한다 (자동 머지 없음, 사람이 요청할 때만). 이 push 가 두 워크플로를 실행한다.
4. 변경된 쪽만 배포된다 (`backend/**`, `frontend/**` 경로 조건). 한쪽만 다시 배포하려면 Actions 화면에서 해당 워크플로를 `deploy` 브랜치로 수동 실행한다.

워크플로가 하는 일:

| | 백엔드 | 프론트 |
|---|---|---|
| 빌드 | `backend/` 에서 `./gradlew clean build -x test` → `backend/Dockerfile` 이 jar 를 이미지로 | `frontend/Dockerfile` 이 이미지 안에서 `npm ci` · `next build` (standalone) |
| 교체 | 이미지 pull → 기존 컨테이너 제거 → 새 컨테이너 시작 (수 초 끊김) | 같음 |
| 성공 판정 | `http://localhost:8097/api/admin/auth-status` 가 200 (20초 대기 후 3초 간격 20회), 안 되면 로그의 `Tomcat started on port` | 시작 10초 뒤에도 실행 중 |

첫 배포는 백엔드가 먼저 떠 있지 않아도 프론트가 뜬다. 프론트는 요청이 올 때 백엔드를 부른다.

## 7. 되돌리기

- **자동**: 새 컨테이너가 성공 판정을 못 넘기면 워크플로가 직전 이미지로 컨테이너를 다시 띄우고 실패로 끝난다.
- **수동 (코드)**: `deploy` 브랜치에서 문제 커밋을 `git revert` 해서 push 한다. 강제 push 는 하지 않는다.
- **수동 (이미지)**: 태그가 `deploy` 하나라 이전 이미지는 태그가 없다. NAS에 남아 있는 이전 이미지 ID로 직접 띄운다.

```bash
D=/var/packages/ContainerManager/target/usr/bin/docker
sudo $D images | grep seoul-promptthon-2026          # 태그 <none> 이 이전 이미지
sudo $D rm -f seoul-promptthon-2026
sudo $D run -d -p 8097:8080 --name seoul-promptthon-2026 --restart unless-stopped \
  -e TZ=Asia/Seoul -e SPRING_PROFILES_ACTIVE=prod -v /etc/localtime:/etc/localtime:ro \
  -v /volume1/projects/seoul-promptthon-2026:/mnt/seoul-promptthon-2026 <이전 이미지 ID>
```

프론트는 `-p 3011:3000 --name seoul-promptthon-2026-front-deploy -e TZ=Asia/Seoul -e NODE_ENV=production` 으로 같은 방식.

DB 스키마는 `ddl-auto: update` 라 되돌려도 추가된 컬럼은 남는다.

## 8. 로그와 상태 확인

```bash
D=/var/packages/ContainerManager/target/usr/bin/docker
sudo $D ps --filter name=seoul-promptthon-2026
sudo $D logs --tail 200 -f seoul-promptthon-2026               # 백엔드
sudo $D logs --tail 200 -f seoul-promptthon-2026-front-deploy  # 프론트
curl -s http://localhost:8097/api/admin/auth-status         # 백엔드 직접
curl -s http://localhost:3011/api/admin/auth-status         # 프론트 경유
```

에이전트는 `/pro-ssh` 로 저장된 서버 `synology-chan4760` 에 접속한다. 배포 실행 기록은 GitHub Actions 의 두 워크플로.

## 9. 템플릿 워크플로에서 손댄 곳

템플릿의 배포 워크플로는 프로젝트가 레포 루트에 있다고 가정한다. 모노레포라서 아래만 고쳤다. 템플릿을 업데이트하면 고친 파일은 그대로 두고 새 판을 `.github/.projectops/incoming/` 에 저장하므로, 업데이트 때 이 목록을 다시 적용할지 확인한다.

| 파일 | 고친 곳 | 이유 |
|---|---|---|
| Spring | build 잡 `defaults.run.working-directory: backend` | `gradlew`, Dockerfile 검사, Gradle 빌드가 `backend/` 기준 |
| Spring | Docker 빌드 `context: ./backend`, `file: ./backend/Dockerfile` | 위와 같음 (`uses` 단계는 working-directory 를 따르지 않음) |
| Spring | `env`: `APPLICATION_YML_DIR`, `DEPLOY_PORT`, `ENABLE_VOLUME_MOUNT`, `HEALTHCHECK_*` | 템플릿이 직접 고치라고 둔 값 |
| React | build 잡 `defaults.run.working-directory: frontend` | `package-lock.json`, `npm`, `.env` 생성이 `frontend/` 기준 |
| React | `cache-dependency-path`, Next 캐시 경로, Docker 빌드 `context` · `file` | 위와 같음 |
| React CI (`PROJECT-REACT-CI.yaml`, `develop` push) | build 잡 `working-directory: frontend`, `cache-dependency-path`, Next 캐시·빌드 로그 경로 | 고치지 않으면 `develop` push 마다 CI 실패 |

배포 단계(SSH 스크립트)는 고치지 않았다.

## 10. 알아 둘 점

- 프론트 워크플로는 러너에서 `npm run build` 를 한 번 하고 Docker 안에서 한 번 더 한다 (템플릿 단계, 결과는 같고 시간만 더 든다).
- 실시간 단계 스트림(SSE): Next.js 는 `compress: false` 로 바로 흘려보내지만 DSM 역방향 프록시(nginx)가 모아서 보낼 수 있다. 첫 배포 뒤 공개 주소에서 단계가 하나씩 뜨는지 확인하고, 한꺼번에 뜨면 백엔드 스트림 응답에 `X-Accel-Buffering: no` 머리글을 넣는다.
- **관리자 화면(`/admin`, `/api/admin/**`)은 아이디·비밀번호 로그인이 필요하다.** 값은 서버의 `backend.env` `ADMIN_USERNAME`, `ADMIN_PASSWORD` 에 둔다. 바꾼 뒤에는 컨테이너를 다시 시작한다.
- `/api/admin/auth-status` 는 워크플로 성공 판정이 부르므로 인증 없이 열려 있다. 항상 `{"isPasswordRequired":true}` 를 돌려준다.
- `/mcp` 는 운영에서 토큰이 필요하다(2026-11-25 설정). 토큰 없이는 401, `Authorization: Bearer <토큰>` 으로 호출한다. 값은 서버의 `backend.env` `MCP_SERVER_TOKEN` 에 있고 사본은 자격 저장소 `seoulit-mcp-token` 에 있다. `MCP_SERVER_TOKEN` 을 비우면 인증 없이 열리므로 비우지 않는다.
- 공식 장소 데이터는 서울릿 데이터 서버 MCP 에서 받는다. 서버의 `backend.env` 에 `DATA_SERVER_TOKEN` 이 있어야 한다(없으면 모든 장소가 미확인). 주소를 바꿀 때만 `DATA_SERVER_URL` 을 넣는다. 사본은 자격 저장소 `seoulit-data-token`.
- 장면 캡처는 시놀로지 MinIO(S3 호환)의 `seoulit` 버킷에 저장한다. `backend.env` 의 `IMAGE_STORAGE_ENDPOINT`, `IMAGE_STORAGE_ACCESS_KEY`, `IMAGE_STORAGE_SECRET_KEY`, `IMAGE_STORAGE_BUCKET` 을 읽고, 비어 있으면 저장하지 않는다. 보존 기간이 지난 분석의 캡처는 함께 삭제된다.
- `SEOUL_OPENAPI_KEY` 가 비어 있으면 혼잡 정보가 나오지 않는다.
- 백엔드 힙 상한은 `backend/Dockerfile` 의 `JAVA_OPTS` (`-Xmx768m`).
