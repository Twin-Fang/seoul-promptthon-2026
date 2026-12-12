/**
 * 서울 소식 카드 넘김 순서 계산 (순수 함수 파일: 불러오기는 타입만)
 */
import type { SeoulCard } from "../../api/seoulitSeoulCardApiTypes";

/** 사진을 다 받았거나, 받을 사진이 없거나, 받기에 실패해 바로 보여 줄 수 있는 카드인지 */
export function isSeoulCardReady(card: SeoulCard, settledImageUrls: ReadonlySet<string>): boolean {
  return card.imageUrl === null || settledImageUrls.has(card.imageUrl);
}

/** 현재 카드 다음으로 보여 줄 카드 순번: 아직 사진을 받는 중인 카드는 건너뜀 (없으면 현재 그대로) */
export function findNextReadyCardIndex(
  cards: readonly SeoulCard[],
  currentIndex: number,
  settledImageUrls: ReadonlySet<string>,
): number {
  for (let step = 1; step < cards.length; step += 1) {
    const candidateIndex = (currentIndex + step) % cards.length;
    if (isSeoulCardReady(cards[candidateIndex], settledImageUrls)) {
      return candidateIndex;
    }
  }
  return currentIndex;
}
