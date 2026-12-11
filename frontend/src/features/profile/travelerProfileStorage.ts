import {
  PROFILE_DIALOG_ANSWERED_STORAGE_KEY,
  SENT_PROFILE_STORAGE_KEY,
  TRAVELER_PROFILE_STORAGE_KEY,
} from "@/core/storageKeys";
import { sendAnonymousProfile } from "@/api/seoulitProfileApiClient";
import { hasAnyProfileValue, parseTravelerProfile, type TravelerProfile } from "./travelerProfile";

/** 이 브라우저에 보관한 내 정보 */
export function readTravelerProfile(): TravelerProfile {
  try {
    return parseTravelerProfile(window.localStorage.getItem(TRAVELER_PROFILE_STORAGE_KEY));
  } catch {
    return parseTravelerProfile(null);
  }
}

export function writeTravelerProfile(profile: TravelerProfile): void {
  try {
    window.localStorage.setItem(TRAVELER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // 저장소를 못 쓰면 이번 검색에만 쓰고 넘어감
  }
}

/** 저장하기·건너뛰기를 한 번이라도 했는지 (예전에 저장한 값이 있어도 답한 것으로 봄) */
export function hasAnsweredProfileDialog(): boolean {
  try {
    return (
      window.localStorage.getItem(PROFILE_DIALOG_ANSWERED_STORAGE_KEY) !== null ||
      window.localStorage.getItem(TRAVELER_PROFILE_STORAGE_KEY) !== null
    );
  } catch {
    return false;
  }
}

export function markProfileDialogAnswered(): void {
  try {
    window.localStorage.setItem(PROFILE_DIALOG_ANSWERED_STORAGE_KEY, "1");
  } catch {
    // 저장소를 못 쓰면 다음 검색에서 다시 물음
  }
}

/** 동의한 내 정보 전송: 빈 값·직전과 같은 값은 건너뜀 > 전송 > 보낸 값 기록 (실패해도 화면은 그대로) */
export async function shareTravelerProfile(profile: TravelerProfile): Promise<void> {
  if (!hasAnyProfileValue(profile)) {
    return;
  }
  const profileText = JSON.stringify(profile);
  try {
    if (window.localStorage.getItem(SENT_PROFILE_STORAGE_KEY) === profileText) {
      return;
    }
    await sendAnonymousProfile(profile);
    window.localStorage.setItem(SENT_PROFILE_STORAGE_KEY, profileText);
  } catch {
    // 집계용 전송이라 실패는 조용히 넘어감 (다음 저장 때 다시 시도)
  }
}
