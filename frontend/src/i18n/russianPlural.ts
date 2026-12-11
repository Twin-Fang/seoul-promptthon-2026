/** 러시아어 복수형 선택: 1 / 2~4 / 그 밖 (11~14 는 마지막 형태) */
export function formatRussianCount(count: number, one: string, few: string, many: string): string {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  const noun =
    lastDigit === 1 && lastTwoDigits !== 11
      ? one
      : lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)
        ? few
        : many;
  return `${count} ${noun}`;
}
