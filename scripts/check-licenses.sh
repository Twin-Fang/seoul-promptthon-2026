#!/usr/bin/env bash
# 라이선스 점검: 백엔드 SBOM 생성 > 프론트엔드 SBOM 생성 > 판정과 보고서 작성
# 종료 코드: GPL 계열 또는 미확인 라이선스가 있으면 1
set -euo pipefail

# 저장소 루트 (실행 위치와 무관)
REPOSITORY_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPLIANCE_DIRECTORY="${REPOSITORY_ROOT}/docs/compliance"
BACKEND_SBOM_PATH="${COMPLIANCE_DIRECTORY}/sbom-backend.cdx.json"
FRONTEND_SBOM_PATH="${COMPLIANCE_DIRECTORY}/sbom-frontend.cdx.json"
# build.gradle 의 cyclonedxDirectBom jsonOutput 과 같은 경로
BACKEND_SBOM_BUILD_PATH="${REPOSITORY_ROOT}/backend/build/reports/cyclonedx/sbom-backend.cdx.json"
# npx 로만 실행 (package.json 의존성에 넣지 않음)
CYCLONEDX_NPM_PACKAGE="@cyclonedx/cyclonedx-npm@7.0.1"

mkdir -p "${COMPLIANCE_DIRECTORY}"

# JAVA_HOME 없으면 macOS 의 JDK 21 탐색
if [[ -z "${JAVA_HOME:-}" && -x /usr/libexec/java_home ]]; then
  JAVA_HOME="$(/usr/libexec/java_home -v 21 2>/dev/null || true)"
  [[ -n "${JAVA_HOME}" ]] && export JAVA_HOME
fi

# 백엔드 SBOM 생성 (runtimeClasspath)
echo "[license check] generating backend sbom"
(cd "${REPOSITORY_ROOT}/backend" && ./gradlew cyclonedxDirectBom --quiet)
cp "${BACKEND_SBOM_BUILD_PATH}" "${BACKEND_SBOM_PATH}"

# 프론트엔드 SBOM 생성 (설치된 node_modules 기준, 개발 의존성 제외)
if [[ ! -d "${REPOSITORY_ROOT}/frontend/node_modules" ]]; then
  echo "[license check] failed : frontend/node_modules not found, run 'npm ci' in frontend first" >&2
  exit 2
fi
echo "[license check] generating frontend sbom"
(cd "${REPOSITORY_ROOT}/frontend" && npx --yes "${CYCLONEDX_NPM_PACKAGE}" \
  --omit dev --output-format JSON --output-file "${FRONTEND_SBOM_PATH}")

# 판정과 보고서 작성 (실패 시 종료 코드 1 그대로 전달)
node "${REPOSITORY_ROOT}/scripts/license-report.mjs"
