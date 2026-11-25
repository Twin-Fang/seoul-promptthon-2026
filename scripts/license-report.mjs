/**
 * 라이선스 보고서 생성: SBOM 2종 읽기 > 컴포넌트 판정 > license-report.md 작성
 * 종료 코드: 실패 또는 미해결 미확인이 1건이라도 있으면 1, 아니면 0
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Verdict, extractLicenseAlternatives, findLicenseException, judgeLicenseAlternatives } from "./license-rules.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const complianceDirectory = join(repositoryRoot, "docs", "compliance");
const frontendDirectory = join(repositoryRoot, "frontend");
const reportPath = join(complianceDirectory, "license-report.md");

// 점검 대상 2개: 백엔드(Maven), 프론트엔드(npm)
const sbomSources = [
  { sideName: "백엔드", fileName: "sbom-backend.cdx.json", isNpm: false },
  { sideName: "프론트엔드", fileName: "sbom-frontend.cdx.json", isNpm: true },
];
// 직접 포함 여부를 확인할 글꼴 패키지
const fontPackageNames = ["pretendard", "@fontsource-variable/inter"];
const fontFilePattern = /\.(woff2?|ttf|otf|eot)$/i;

/**
 * npm 패키지 이름 > node_modules package.json의 license 값 (없으면 null)
 */
function readNodeModulesLicense(packageName) {
  const packageJsonPath = join(frontendDirectory, "node_modules", packageName, "package.json");
  if (!existsSync(packageJsonPath)) return null;
  const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  if (typeof packageJson.license === "string") return packageJson.license;
  if (packageJson.license?.type) return packageJson.license.type;
  // 옛 형식: licenses 배열
  const legacyLicenseTypes = (packageJson.licenses ?? []).map((entry) => entry.type).filter(Boolean);
  return legacyLicenseTypes.length > 0 ? legacyLicenseTypes.join(" OR ") : null;
}

/**
 * SBOM 1개 > 판정된 컴포넌트 목록 (루트 프로젝트 자신은 제외)
 */
function readJudgedComponents(sbomSource) {
  const sbom = JSON.parse(readFileSync(join(complianceDirectory, sbomSource.fileName), "utf8"));
  return (sbom.components ?? []).map((component) => {
    const packageName = component.group ? `${component.group}${sbomSource.isNpm ? "/" : ":"}${component.name}` : component.name;
    let alternatives = extractLicenseAlternatives(component.licenses);
    let licenseSource = "SBOM";
    // SBOM에 라이선스 없음 > npm은 node_modules에서 보완, Maven은 미확인 유지
    if (alternatives.length === 0 && sbomSource.isNpm) {
      const nodeModulesLicense = readNodeModulesLicense(packageName);
      if (nodeModulesLicense) {
        alternatives = extractLicenseAlternatives([{ expression: nodeModulesLicense }]);
        licenseSource = "node_modules";
      }
    }
    return {
      sideName: sbomSource.sideName,
      packageName,
      version: component.version ?? "",
      isOptional: component.scope === "optional",
      licenseSource,
      ...judgeLicenseAlternatives(alternatives),
    };
  });
}

/**
 * 디렉터리 아래 글꼴 파일 경로 목록 (없는 디렉터리는 빈 목록)
 */
function findFontFiles(directoryPath) {
  if (!existsSync(directoryPath)) return [];
  return readdirSync(directoryPath, { recursive: true })
    .map(String)
    .filter((relativePath) => fontFilePattern.test(relativePath));
}

/**
 * 글꼴·비패키지 자산 절: package.json 선언, 설치된 라이선스, 불러오는 위치, 저장소 내 글꼴 파일
 */
function buildFontSectionLines() {
  const packageJson = JSON.parse(readFileSync(join(frontendDirectory, "package.json"), "utf8"));
  const layoutPath = join(frontendDirectory, "src", "app", "layout.tsx");
  const layoutSource = existsSync(layoutPath) ? readFileSync(layoutPath, "utf8") : "";
  const lines = ["| 글꼴 패키지 | package.json 선언 | 설치된 라이선스 | layout.tsx에서 불러옴 |", "|---|---|---|---|"];
  for (const fontPackageName of fontPackageNames) {
    const declaredVersion = packageJson.dependencies?.[fontPackageName] ?? "선언 없음";
    const installedLicense = readNodeModulesLicense(fontPackageName) ?? "미확인";
    const isImportedInLayout = layoutSource.includes(`"${fontPackageName}/`);
    lines.push(`| ${fontPackageName} | ${declaredVersion} | ${installedLicense} | ${isImportedInLayout ? "예" : "아니오"} |`);
  }
  const committedFontFiles = [
    ...findFontFiles(join(frontendDirectory, "public")).map((path) => `frontend/public/${path}`),
    ...findFontFiles(join(frontendDirectory, "src")).map((path) => `frontend/src/${path}`),
  ];
  lines.push(
    "",
    "- 글꼴 적재 방식: npm 패키지의 CSS를 `frontend/src/app/layout.tsx`에서 import > Next.js 빌드가 woff2를 번들에 포함 (자체 호스팅, 외부 글꼴 CDN 호출 코드 없음)",
    `- 저장소에 직접 넣은 글꼴 파일 (frontend/public, frontend/src): ${committedFontFiles.length === 0 ? "없음" : committedFontFiles.join(", ")}`,
    "- 지도 타일: `frontend/src/design/components/NumberedRouteMap.tsx`가 실행 시 `tile.openstreetmap.org`에서 받아 옴 (저장소에 미포함, 데이터 라이선스 ODbL, 화면에 출처 표기). 패키지가 아니므로 SBOM과 위 판정에 포함되지 않음",
    "- `frontend/public/icons/icon-192.png`, `icon-512.png`: 저장소에 들어 있는 이미지. 출처와 라이선스는 이 점검에서 확인하지 않음",
  );
  return lines;
}

const escapeTableCell = (text) => String(text).replaceAll("|", "\\|");

/**
 * 판정 목록 > 판정별 항목 표기 (없으면 "없음")
 */
function buildVerdictListLines(components, isIncluded) {
  const matchedComponents = components.filter(isIncluded);
  if (matchedComponents.length === 0) return ["- 없음"];
  return matchedComponents.map(
    (component) =>
      `- [${component.sideName}] ${component.packageName} ${component.version}: ${component.licenseLabel}${component.isOptional ? " (선택 의존성)" : ""}`,
  );
}

/**
 * 한쪽 컴포넌트 목록 > 라이선스별 개수 표
 */
function buildSummaryLines(sideName, components) {
  const countByLicenseLabel = new Map();
  for (const component of components) {
    countByLicenseLabel.set(component.licenseLabel, (countByLicenseLabel.get(component.licenseLabel) ?? 0) + 1);
  }
  const sortedCounts = [...countByLicenseLabel.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
  return [
    `### ${sideName} (컴포넌트 ${components.length}개)`,
    "",
    "| 라이선스 | 개수 |",
    "|---|---|",
    ...sortedCounts.map(([licenseLabel, count]) => `| ${escapeTableCell(licenseLabel)} | ${count} |`),
    "",
  ];
}

// 검토 완료 예외 목록 (LGPL 계열만, 이유와 검토일 포함)
const licenseExceptionsPath = join(dirname(fileURLToPath(import.meta.url)), "license-exceptions.json");
const licenseExceptions = existsSync(licenseExceptionsPath)
  ? JSON.parse(readFileSync(licenseExceptionsPath, "utf8")).exceptions
  : [];

/**
 * 실패 판정 중 등록된 예외에 해당하는 것 > 예외 판정으로 변경 (이유 첨부)
 */
function applyLicenseExceptions(components) {
  return components.map((component) => {
    if (component.verdict !== Verdict.FAIL) return component;
    const licenseException = findLicenseException(component.packageName, component.licenseLabel, licenseExceptions);
    if (licenseException === null) return component;
    return { ...component, verdict: Verdict.EXCEPTION, exceptionReason: licenseException.reason, exceptionReviewedAt: licenseException.reviewedAt };
  });
}

// SBOM 읽기와 판정
const componentsBySide = sbomSources.map((sbomSource) => ({ sbomSource, components: applyLicenseExceptions(readJudgedComponents(sbomSource)) }));
const allComponents = componentsBySide.flatMap((side) => side.components);
const countByVerdict = (verdict) => allComponents.filter((component) => component.verdict === verdict).length;
const failedCount = countByVerdict(Verdict.FAIL);
const unknownCount = countByVerdict(Verdict.UNKNOWN);
const isPassed = failedCount === 0 && unknownCount === 0;

// 보고서 날짜 (로컬 기준 yyyy-MM-dd)
const now = new Date();
const reportDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const reportLines = [
  "# 라이선스 점검 보고서",
  "",
  "`scripts/check-licenses.sh`가 생성하는 파일. 직접 고치지 않음.",
  "",
  `- 점검일: ${reportDate}`,
  `- 결과: ${isPassed ? "PASS" : "FAIL"}`,
  `- 실패 ${failedCount}건, 미확인 ${unknownCount}건, 예외 ${countByVerdict(Verdict.EXCEPTION)}건, 검토 필요 ${countByVerdict(Verdict.REVIEW)}건, 이중 라이선스 ${countByVerdict(Verdict.DUAL)}건, 통과 ${countByVerdict(Verdict.PASS)}건 (전체 ${allComponents.length}개)`,
  "- 대상: `sbom-backend.cdx.json` (Gradle runtimeClasspath), `sbom-frontend.cdx.json` (npm 운영 의존성, 개발 의존성 제외)",
  "",
  "## 판정 규칙",
  "",
  "| 판정 | 조건 | 종료 코드 |",
  "|---|---|---|",
  "| 실패 | 선택할 수 있는 라이선스가 전부 GPL, AGPL, LGPL (SPDX 식별자와 이름 모두 검사) | 1 |",
  "| 미확인 | SBOM에 라이선스 없음, npm은 `node_modules/<패키지>/package.json`으로 보완 후에도 없음 | 1 |",
  "| 검토 필요 | GPL 계열이 아닌 선택지 없이 `GPL-2.0-with-classpath-exception`만 있음 | 0 |",
  "| 통과(이중 라이선스) | `A OR B` 중 GPL 계열이 아닌 선택지가 있음. 그쪽을 선택한 것으로 봄 | 0 |",
  "| 통과 | 그 외 | 0 |",
  "",
  "- Maven POM에 라이선스가 여러 개 적힌 경우 선택 관계(OR)로 해석함. POM만으로는 OR과 AND를 구분할 수 없어 관례를 따른 것이며, 아래 이중 라이선스 목록의 항목은 각 프로젝트 공지로 확인이 필요함",
  "- 선택 의존성(optional)도 운영 의존성과 같은 규칙으로 판정함",
  "- 이 점검은 SBOM에 적힌 선언 라이선스만 봄. 법률 검토가 아님",
  "",
  "## 실패 항목",
  "",
  ...buildVerdictListLines(allComponents, (component) => component.verdict === Verdict.FAIL),
  "",
  "## 미확인 항목",
  "",
  ...buildVerdictListLines(allComponents, (component) => component.verdict === Verdict.UNKNOWN),
  "",
  "### 예외 (LGPL 계열, 검토 완료)",
  "",
  ...(allComponents.some((component) => component.verdict === Verdict.EXCEPTION)
    ? allComponents
        .filter((component) => component.verdict === Verdict.EXCEPTION)
        .map(
          (component) =>
            `- [${component.sideName}] ${component.packageName} ${component.version}: ${component.licenseLabel} · 이유: ${component.exceptionReason} (검토 ${component.exceptionReviewedAt})`,
        )
    : ["- 없음"]),
  "",
  "## 검토 필요 항목 (클래스패스 예외만 있음)",
  "",
  ...buildVerdictListLines(allComponents, (component) => component.verdict === Verdict.REVIEW),
  "",
  "## 이중 라이선스 (GPL 계열이 아닌 선택지를 선택)",
  "",
  ...buildVerdictListLines(allComponents, (component) => component.verdict === Verdict.DUAL),
  "",
  "## 클래스패스 예외가 포함된 항목",
  "",
  ...buildVerdictListLines(allComponents, (component) => component.hasClasspathException),
  "",
  "## 라이선스별 개수",
  "",
  ...componentsBySide.flatMap((side) => buildSummaryLines(side.sbomSource.sideName, side.components)),
  "## 글꼴과 비패키지 자산",
  "",
  ...buildFontSectionLines(),
  "",
  "## 전체 목록",
  "",
  "| 구분 | 패키지 | 버전 | 라이선스 | 판정 | 출처 |",
  "|---|---|---|---|---|---|",
  ...allComponents.map(
    (component) =>
      `| ${component.sideName} | ${escapeTableCell(component.packageName)} | ${component.version} | ${escapeTableCell(component.licenseLabel)} | ${component.verdict} | ${component.licenseSource} |`,
  ),
  "",
];

writeFileSync(reportPath, reportLines.join("\n"), "utf8");
console.log(`[license check] result ${isPassed ? "PASS" : "FAIL"} : failed ${failedCount}, unknown ${unknownCount}, total ${allComponents.length} -> ${reportPath}`);
process.exit(isPassed ? 0 : 1);
