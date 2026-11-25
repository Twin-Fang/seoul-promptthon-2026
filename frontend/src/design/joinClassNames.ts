/**
 * 클래스 이름 묶기: 빈 값(false, null, undefined) 제외 > 공백으로 연결
 */
export function joinClassNames(
  ...classNames: Array<string | false | null | undefined>
): string {
  return classNames.filter(Boolean).join(" ");
}
