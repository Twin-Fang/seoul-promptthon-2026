# 비밀값 스캔 기록

- 점검일: 2026-11-25
- 도구: gitleaks 8.30.1 (공식 GitHub 릴리스 `gitleaks_8.30.1_darwin_arm64.tar.gz`, 배포된 SHA-256 체크섬 일치 확인)
- 규칙: gitleaks 기본 규칙 전체
- 출력: 모든 실행에 `--redact` 적용. 이 문서와 스캔 출력에 비밀값 없음

## 결과 요약

| 범위 | 스캔 대상 | 발견 |
|---|---|---|
| Git 이력 | 전체 참조(`--all`)의 커밋 22개 | 0건 |
| 작업 트리, 추적 파일 | 스캔 시점의 파일 내용 (미커밋 변경 포함) | 0건 |
| 작업 트리, 추적하지 않는 파일 | `.gitignore` 대상 포함 | 2건 (`backend/.env`, 저장소에 올라간 적 없음) |

저장소에 커밋된 비밀값은 발견되지 않음.

## 실행 환경에 대한 사실

- `gitleaks`는 이 컴퓨터에 설치되어 있지 않았음. 공식 릴리스 바이너리를 `/tmp/gitleaks-download/bin/gitleaks`에 받아 실행함 (시스템에 설치하지 않음)
- Docker 이미지 방식(`zricethezav/gitleaks`)은 사용하지 못함. Docker 데몬이 모든 API 호출에 500 오류를 반환함
- 정규식 대체 스캔은 쓰지 않음. 아래 결과는 전부 gitleaks 실행 결과

## 1. Git 이력 스캔

```bash
cd <저장소 루트>
gitleaks git --log-opts="--all" --redact --no-banner \
  --report-format json --report-path /tmp/gitleaks-download/history.json .
```

- 스캔 위치: 작업용 worktree. worktree의 `.git`은 본 저장소 gitdir를 가리키는 파일이며, `--all`로 본 저장소의 모든 참조를 읽음
- 참조 8개: 로컬 브랜치 2개(`main`, `20261125_#4_...`), 원격 추적 브랜치 4개(`origin/main`, `origin/develop`, `origin/deploy`, `origin/20261125_#4_...`), `origin/HEAD`, 태그 1개(`v0.0.2`)
- 커밋: `git rev-list --all --count` 24개. gitleaks 로그는 `22 commits scanned`. 차이 2개는 병합 커밋 2개(`git rev-list --all --merges --count` = 2)로, 자체 변경 내용이 없어 집계되지 않음
- 스캔 시점 HEAD: `6c709bc`
- 원격 브랜치는 마지막 fetch 시점 기준. 이번 점검에서 fetch는 하지 않음
- 결과: `no leaks found` (0건)

## 2. 작업 트리 스캔

```bash
cd <저장소 루트>
gitleaks dir --config scripts/gitleaks-working-tree.toml --redact --no-banner \
  --report-format json --report-path /tmp/gitleaks-download/working-tree.json .
```

- 대상: 작업 디렉터리의 모든 파일. 커밋하지 않은 변경과 추적하지 않는 파일 포함
- 제외 디렉터리 5개 (`scripts/gitleaks-working-tree.toml`): `backend/build`, `backend/.gradle`, `backend/data`, `frontend/node_modules`, `frontend/.next`. 생성물과 외부 패키지라서 제외함. 이 디렉터리들은 스캔하지 않았음
- 결과: 2건

| 파일 | 규칙 ID | 줄 | 값 | Git 추적 | 분류 |
|---|---|---|---|---|---|
| `backend/.env` | `gcp-api-key` | 3 | REDACTED | 추적 안 함 | gitignore된 로컬 파일 |
| `backend/.env` | `generic-api-key` | 11 | REDACTED | 추적 안 함 | gitignore된 로컬 파일 |

`backend/.env`가 저장소에 올라간 적이 없음을 확인한 명령:

| 명령 | 결과 |
|---|---|
| `git ls-files backend/.env` | 출력 없음 (추적하지 않음) |
| `git log --all --oneline -- backend/.env` | 출력 없음 (어느 브랜치 이력에도 없음) |
| `git check-ignore -v backend/.env` | `.gitignore:8:.env` (무시 규칙 적용 중) |

- 추적 중인 env 계열 파일은 `backend/.env.example`, `frontend/.env.example` 2개뿐이며 둘 다 발견 0건
- `frontend/.env.local`도 추적하지 않는 로컬 파일이며 발견 0건

## 한계

- gitleaks 기본 규칙에 걸리는 형식만 탐지함. 형식이 없는 비밀번호나 사내 고유 토큰은 놓칠 수 있음
- 작업 트리 결과는 스캔 시점의 스냅샷. 그 뒤에 바뀐 파일은 포함되지 않음
- `backend/.env`의 키는 로컬에만 있으나 실제 값임. 파일을 공유하거나 화면에 띄우지 않도록 주의가 필요함
