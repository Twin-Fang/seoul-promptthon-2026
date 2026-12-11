/** 러시아어 복수형 선택: 1 / 2~4 / 그 밖 (11~14 는 마지막 형태) */
export function pickRussianPlural(count: number, one: string, few: string, many: string): string {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return many;
  if (lastDigit === 1) return one;
  return lastDigit >= 2 && lastDigit <= 4 ? few : many;
}

export function formatRussianCount(count: number, one: string, few: string, many: string): string {
  return `${count} ${pickRussianPlural(count, one, few, many)}`;
}
