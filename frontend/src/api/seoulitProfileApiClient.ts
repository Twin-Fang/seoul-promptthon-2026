/**
 * 익명 프로필 API: 저장(동의한 경우만), 관리자 집계
 */
import { isMockApiEnabled, requestJson, sendRequest } from "./seoulitApiClient";

export interface ProfileStatistics {
  totalCount: number;
  // 이 건수 미만인 값은 서버가 빼고 보냄
  minimumGroupSize: number;
  groups: Array<{
    dimension: "countryCode" | "ageGroup" | "gender" | "interest" | "condition";
    value: string;
    count: number;
  }>;
}

export interface AnonymousProfileBody {
  countryCode: string | null;
  ageGroup: string | null;
  gender: string | null;
  interests: string[];
  conditions: string[];
}

/** 익명 프로필 저장 (응답 본문 없음) */
export async function sendAnonymousProfile(profile: AnonymousProfileBody): Promise<void> {
  if (isMockApiEnabled) {
    return;
  }
  await sendRequest({
    method: "POST",
    path: "/api/profiles",
    requestBody: { ...profile, isConsentGiven: true },
  });
}

export function fetchProfileStatistics(): Promise<ProfileStatistics> {
  return requestJson({ method: "GET", path: "/api/admin/profile-statistics" });
}
