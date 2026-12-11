/**
 * 내 정보 (Figma 71:5727): 선택지, 저장 형태, 저장값 해석
 * 선택지를 늘릴 때는 아래 목록에 한 줄 + i18n/profileMessages.ts 의 이름(en, ko)
 */
export const AGE_GROUPS = ["teens", "twenties", "thirties", "forties", "fifties", "sixtiesPlus"] as const;
export const GENDERS = ["female", "male", "undisclosed"] as const;
export const INTERESTS = [
  "food", "cafe", "history", "kCulture", "shopping", "nightView", "market", "performance",
] as const;
export const TRAVEL_CONDITIONS = ["avoidCrowds", "stepFree", "budget", "indoor"] as const;
// 국적 선택지 (ISO 3166 코드, 이름은 브라우저의 Intl.DisplayNames 로 화면 언어에 맞춤)
export const COUNTRY_CODES = [
  "KR", "US", "JP", "CN", "TW", "HK", "TH", "VN", "PH", "ID", "MY", "SG", "IN", "AU", "CA", "GB", "FR", "DE", "ES",
] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number];
export type Gender = (typeof GENDERS)[number];
export type Interest = (typeof INTERESTS)[number];
export type TravelCondition = (typeof TRAVEL_CONDITIONS)[number];
export type CountryCode = (typeof COUNTRY_CODES)[number];

export interface TravelerProfile {
  countryCode: CountryCode | null;
  ageGroup: AgeGroup | null;
  gender: Gender | null;
  interests: Interest[];
  conditions: TravelCondition[];
}

export const emptyTravelerProfile: TravelerProfile = {
  countryCode: null,
  ageGroup: null,
  gender: null,
  interests: [],
  conditions: [],
};

function toKnownValue<Value extends string>(options: readonly Value[], value: unknown): Value | null {
  return options.find((option) => option === value) ?? null;
}

function toKnownList<Value extends string>(options: readonly Value[], values: unknown): Value[] {
  return Array.isArray(values) ? options.filter((option) => values.includes(option)) : [];
}

/** 저장해 둔 글 > 내 정보 (없거나 깨졌으면 빈 값, 모르는 선택지는 버림) */
export function parseTravelerProfile(storedText: string | null): TravelerProfile {
  let stored: Record<string, unknown> | null = null;
  try {
    stored = JSON.parse(storedText ?? "null");
  } catch {
    return emptyTravelerProfile;
  }
  if (stored === null || typeof stored !== "object") {
    return emptyTravelerProfile;
  }
  return {
    countryCode: toKnownValue(COUNTRY_CODES, stored.countryCode),
    ageGroup: toKnownValue(AGE_GROUPS, stored.ageGroup),
    gender: toKnownValue(GENDERS, stored.gender),
    interests: toKnownList(INTERESTS, stored.interests),
    conditions: toKnownList(TRAVEL_CONDITIONS, stored.conditions),
  };
}

/** 하나만 고르는 항목: 같은 것을 다시 누르면 해제 */
export function toggleSingle<Value>(selected: Value | null, pressed: Value): Value | null {
  return selected === pressed ? null : pressed;
}

/** 여러 개 고르는 항목: 있으면 빼고 없으면 더함 */
export function toggleInList<Value>(selected: Value[], pressed: Value): Value[] {
  return selected.includes(pressed)
    ? selected.filter((value) => value !== pressed)
    : [...selected, pressed];
}

/** 고른 항목이 하나라도 있는지 */
export function hasAnyProfileValue(profile: TravelerProfile): boolean {
  return (
    profile.countryCode !== null ||
    profile.ageGroup !== null ||
    profile.gender !== null ||
    profile.interests.length > 0 ||
    profile.conditions.length > 0
  );
}
