# 컴플라이언스 산출물

SBOM, 라이선스 점검, 비밀값 스캔 기록. 기준일 2026-11-25.

## 현재 상태

| 항목 | 결과 |
|---|---|
| 라이선스 점검 | FAIL (LGPL 2건: `org.hibernate.orm:hibernate-core`, `@img/sharp-libvips-darwin-arm64`) |
| 비밀값 스캔, Git 이력 | 0건 |
| 비밀값 스캔, 작업 트리 | 추적 파일 0건, gitignore된 로컬 파일 `backend/.env` 2건 |
| 저장소 LICENSE 파일 | 미정. 저장소 소유자 결정 대기 중이며 아직 추가하지 않음 |

## 파일

| 파일 | 내용 | 만드는 방법 |
|---|---|---|
| `sbom-backend.cdx.json` | 백엔드 SBOM. CycloneDX 1.6 JSON, Gradle `runtimeClasspath`만 포함 (테스트 의존성 제외) | `scripts/check-licenses.sh` |
| `sbom-frontend.cdx.json` | 프론트엔드 SBOM. CycloneDX 1.7 JSON, npm 운영 의존성만 포함 (개발 의존성 제외) | `scripts/check-licenses.sh` |
| `license-report.md` | 라이선스 판정 결과, 라이선스별 개수, 전체 목록, 글꼴 자산 | `scripts/check-licenses.sh` |
| `secret-scan.md` | gitleaks 스캔 기록 | 아래 명령 실행 후 직접 갱신 |

관련 코드:

| 파일 | 역할 |
|---|---|
| `scripts/check-licenses.sh` | 진입점. SBOM 2종 생성 > 판정 > 보고서 작성 |
| `scripts/license-report.mjs` | SBOM 읽기와 보고서 작성 (Node 기본 모듈만 사용) |
| `scripts/license-rules.mjs` | 판정 규칙 |
| `scripts/gitleaks-working-tree.toml` | 작업 트리 스캔의 제외 디렉터리 |
| `backend/build.gradle` | CycloneDX Gradle 플러그인 `org.cyclonedx.bom` 3.6.1 설정 |

## 다시 만들기

### SBOM과 라이선스 보고서

```bash
# 사전 조건: JDK 21, frontend 에서 npm ci 완료
scripts/check-licenses.sh
```

- 어느 위치에서 실행해도 됨. 종료 코드 0은 PASS, 1은 FAIL, 2는 `frontend/node_modules` 없음
- `JAVA_HOME`이 없으면 macOS에서 `/usr/libexec/java_home -v 21`로 찾음

SBOM만 따로 만들 때:

```bash
# 백엔드 > backend/build/reports/cyclonedx/sbom-backend.cdx.json
cd backend && ./gradlew cyclonedxDirectBom

# 프론트엔드 (package.json 에 추가하지 않고 npx 로 실행)
cd frontend && npx --yes @cyclonedx/cyclonedx-npm@7.0.1 \
  --omit dev --output-format JSON --output-file ../docs/compliance/sbom-frontend.cdx.json
```

### 비밀값 스캔

```bash
# Git 이력 (모든 브랜치와 태그)
gitleaks git --log-opts="--all" --redact --no-banner .

# 작업 트리 (생성물 디렉터리 5개 제외)
gitleaks dir --config scripts/gitleaks-working-tree.toml --redact --no-banner .
```

- 항상 `--redact`를 붙임. 결과를 `secret-scan.md`에 옮길 때 비밀값은 적지 않음

## 라이선스 점검 규칙

- GPL, AGPL, LGPL만 선택할 수 있는 컴포넌트가 1개라도 있으면 FAIL (종료 코드 1). SPDX 식별자와 라이선스 이름을 모두 검사함
- 라이선스 정보가 없는 컴포넌트는 "미확인"으로 세고 FAIL 처리. npm은 `node_modules/<패키지>/package.json`의 `license`로 먼저 보완함
- `A OR B`처럼 GPL 계열이 아닌 선택지가 있으면 통과. 보고서의 이중 라이선스 목록에 적음
- `GPL-2.0-with-classpath-exception`만 있는 컴포넌트는 "검토 필요"로 따로 적음. 자동 FAIL은 아님
- Maven POM에 라이선스가 여러 개면 선택 관계(OR)로 해석함. 관례에 따른 해석임
- 자세한 표는 `license-report.md`의 "판정 규칙" 절

## 알려진 사실과 한계

- H2는 `MPL-2.0 OR EPL-1.0`, PostgreSQL JDBC 드라이버는 `BSD-2-Clause`, Pretendard와 Inter 글꼴은 `OFL-1.1`. 세 가지 모두 SBOM에서 같은 값으로 확인됨
- 글꼴은 npm 패키지(`pretendard`, `@fontsource-variable/inter`)로 들어오며 저장소에 글꼴 파일을 직접 넣지 않음
- 프론트엔드 SBOM은 실행한 컴퓨터에 설치된 `node_modules` 기준임. `@img/sharp-*`처럼 운영체제별로 달라지는 선택 의존성은 macOS arm64용만 잡힘. 배포 환경(Linux)에서는 다른 플랫폼 패키지가 설치됨
- FAIL 2건은 의존성을 바꾸거나 저장소 소유자가 예외로 인정해야 해소됨. 이 작업에서는 의존성을 바꾸지 않았고 예외 목록도 두지 않음
- SBOM의 `serialNumber`와 `timestamp`는 실행할 때마다 바뀜
