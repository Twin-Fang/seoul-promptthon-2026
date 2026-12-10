export interface TypingFrame {
  textIndex: number;
  visibleText: string;
  // 문장을 끝까지 친 상태 (결과를 보여 줄 때)
  isComplete: boolean;
}

/** 틱 번호 > 지금 치는 문장과 보이는 글자 (다 친 뒤 holdTickCount 만큼 머물고 다음 문장, 끝나면 처음부터) */
export function toTypingFrame(
  texts: string[],
  tickIndex: number,
  holdTickCount: number,
): TypingFrame {
  // 한글·이모지를 글자 단위로 자름
  const characterLists = texts.map((text) => Array.from(text));
  const cycleTickCount = characterLists.reduce(
    (total, characters) => total + characters.length + holdTickCount,
    0,
  );
  let remainingTicks = tickIndex % cycleTickCount;
  let textIndex = 0;
  while (remainingTicks >= characterLists[textIndex].length + holdTickCount) {
    remainingTicks -= characterLists[textIndex].length + holdTickCount;
    textIndex += 1;
  }
  const characters = characterLists[textIndex];
  return {
    textIndex,
    visibleText: characters.slice(0, remainingTicks).join(""),
    isComplete: remainingTicks >= characters.length,
  };
}
