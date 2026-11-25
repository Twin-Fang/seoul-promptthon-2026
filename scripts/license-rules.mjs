/**
 * 라이선스 판정 규칙: GPL 계열 탐지, SPDX 표현식 해석, 컴포넌트 판정
 * 라이선스 항목 > 선택지(OR) 목록 > 선택지별 분류 > 컴포넌트 판정 1개
 */

// SPDX 식별자 안의 GPL 계열 (GPL-3.0, LGPL-2.1-only, AGPL-3.0-or-later)
const GPL_FAMILY_IDENTIFIER_PATTERN = /(^|[^A-Za-z])(AGPL|LGPL|GPL)([^A-Za-z]|$)/i;
// 이름으로만 적힌 GPL 계열 (GNU Library General Public License v2.1 or later)
const GPL_FAMILY_NAME_PATTERN =
  /GNU\s+(Affero\s+|Lesser\s+|Library\s+)?General\s+Public\s+Licen[sc]e/i;
// 클래스패스 예외 (GPL-2.0-with-classpath-exception, GPL-2.0-only WITH Classpath-exception-2.0)
const CLASSPATH_EXCEPTION_PATTERN = /classpath[-\s]?exception/i;

// 라이선스 용어 분류: GPL 계열, 클래스패스 예외 붙은 GPL, 그 외
export const TermKind = Object.freeze({
  GPL_FAMILY: "GPL_FAMILY",
  CLASSPATH_EXCEPTION: "CLASSPATH_EXCEPTION",
  OTHER: "OTHER",
});

// 컴포넌트 판정 5종
export const Verdict = Object.freeze({
  PASS: "통과",
  DUAL: "통과(이중 라이선스)",
  REVIEW: "검토 필요",
  FAIL: "실패",
  UNKNOWN: "미확인",
  // 실패 판정이지만 license-exceptions.json 에 이유와 함께 등록된 것 (LGPL 계열만)
  EXCEPTION: "예외(검토 완료)",
});

// 예외로 둘 수 없는 계열 (GPL, AGPL): LGPL만 예외 허용
const NON_EXCEPTABLE_PATTERN = /(^|[^A-Za-z])(AGPL|GPL)([^A-Za-z]|$)/i;

/**
 * 실패 컴포넌트 > 등록된 예외 1건 또는 null (이름 접두 일치, GPL·AGPL은 항상 null)
 */
export function findLicenseException(packageName, licenseLabel, licenseExceptions) {
  if (NON_EXCEPTABLE_PATTERN.test(licenseLabel.replace(/LGPL/gi, ""))) return null;
  return (
    licenseExceptions.find((licenseException) => packageName.startsWith(licenseException.packageName)) ?? null
  );
}

/**
 * 라이선스 용어 1개 > 분류 (클래스패스 예외 먼저 확인)
 */
export function classifyLicenseTerm(licenseTerm) {
  if (CLASSPATH_EXCEPTION_PATTERN.test(licenseTerm)) return TermKind.CLASSPATH_EXCEPTION;
  if (GPL_FAMILY_IDENTIFIER_PATTERN.test(licenseTerm)) return TermKind.GPL_FAMILY;
  if (GPL_FAMILY_NAME_PATTERN.test(licenseTerm)) return TermKind.GPL_FAMILY;
  return TermKind.OTHER;
}

/**
 * SPDX 표현식 > 선택지 목록 (선택지 1개 = AND로 묶인 용어 배열)
 * 예: "(MIT OR GPL-3.0) AND ISC" > [[MIT, ISC], [GPL-3.0, ISC]]
 */
export function parseLicenseExpression(licenseExpression) {
  const tokens = licenseExpression.replace(/([()])/g, " $1 ").trim().split(/\s+/);
  let position = 0;

  const parseAtom = () => {
    if (tokens[position] === "(") {
      position += 1;
      const alternatives = parseOr();
      position += 1; // 닫는 괄호
      return alternatives;
    }
    let licenseTerm = tokens[position] ?? "";
    position += 1;
    // WITH 예외는 앞 용어에 붙임
    if ((tokens[position] ?? "").toUpperCase() === "WITH") {
      licenseTerm += ` WITH ${tokens[position + 1] ?? ""}`;
      position += 2;
    }
    return [[licenseTerm]];
  };

  const parseAnd = () => {
    let alternatives = parseAtom();
    while ((tokens[position] ?? "").toUpperCase() === "AND") {
      position += 1;
      const rightAlternatives = parseAtom();
      // AND: 양쪽 선택지의 모든 조합
      alternatives = alternatives.flatMap((left) =>
        rightAlternatives.map((right) => [...left, ...right]),
      );
    }
    return alternatives;
  };

  function parseOr() {
    const alternatives = parseAnd();
    while ((tokens[position] ?? "").toUpperCase() === "OR") {
      position += 1;
      alternatives.push(...parseAnd());
    }
    return alternatives;
  }

  return parseOr().filter((alternative) => alternative.some((term) => term.length > 0));
}

/**
 * CycloneDX licenses 배열 > 선택지 목록
 * 항목이 여러 개면 서로 선택 관계(OR)로 봄 (Maven POM 다중 라이선스 관례)
 */
export function extractLicenseAlternatives(licenseEntries) {
  const alternatives = [];
  for (const licenseEntry of licenseEntries ?? []) {
    if (licenseEntry.expression) {
      alternatives.push(...parseLicenseExpression(licenseEntry.expression));
      continue;
    }
    const licenseIdentifier = licenseEntry.license?.id ?? licenseEntry.license?.name;
    if (!licenseIdentifier) continue;
    // id는 SPDX 식이 아니라 단일 값, 이름은 공백이 있어 통째로 한 용어
    alternatives.push([licenseIdentifier.trim()]);
  }
  return alternatives;
}

/**
 * 선택지 1개 > 분류 (GPL 계열 용어가 하나라도 있으면 GPL 계열)
 */
function classifyAlternative(alternative) {
  const termKinds = alternative.map(classifyLicenseTerm);
  if (termKinds.includes(TermKind.GPL_FAMILY)) return TermKind.GPL_FAMILY;
  if (termKinds.includes(TermKind.CLASSPATH_EXCEPTION)) return TermKind.CLASSPATH_EXCEPTION;
  return TermKind.OTHER;
}

/**
 * 선택지 목록 > 판정과 표시용 라이선스 문자열
 * 실패: 모든 선택지가 GPL 계열 / 검토 필요: GPL 계열이 아닌 선택지 없이 클래스패스 예외만 있음
 */
export function judgeLicenseAlternatives(alternatives) {
  const licenseLabel = alternatives.map((alternative) => alternative.join(" AND ")).join(" OR ");
  if (alternatives.length === 0) {
    return { verdict: Verdict.UNKNOWN, licenseLabel: "미확인", hasClasspathException: false };
  }
  const alternativeKinds = alternatives.map(classifyAlternative);
  const hasOtherAlternative = alternativeKinds.includes(TermKind.OTHER);
  const hasGplFamilyAlternative = alternativeKinds.includes(TermKind.GPL_FAMILY);
  const hasClasspathException = alternativeKinds.includes(TermKind.CLASSPATH_EXCEPTION);

  let verdict = Verdict.PASS;
  if (!hasOtherAlternative && !hasClasspathException) verdict = Verdict.FAIL;
  else if (!hasOtherAlternative) verdict = Verdict.REVIEW;
  else if (hasGplFamilyAlternative || hasClasspathException) verdict = Verdict.DUAL;

  return { verdict, licenseLabel, hasClasspathException };
}
