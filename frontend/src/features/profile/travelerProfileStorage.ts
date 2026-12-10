import { TRAVELER_PROFILE_STORAGE_KEY } from "@/core/storageKeys";
import { parseTravelerProfile, type TravelerProfile } from "./travelerProfile";

/** 이 브라우저에 보관한 내 정보 (서버로 보내지 않음) */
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
