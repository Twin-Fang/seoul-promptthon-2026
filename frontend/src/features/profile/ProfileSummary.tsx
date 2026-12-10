import type { UiLanguage } from "@/api/seoulitApiTypes";
import { getProfileMessages } from "@/i18n/profileMessages";
import { readTravelerProfile } from "./travelerProfileStorage";

/** 결과 화면의 "내 조건" 줄 (고른 것이 없으면 그리지 않음) */
export function ProfileSummary({ uiLanguage }: { uiLanguage: UiLanguage }) {
  const messages = getProfileMessages(uiLanguage);
  const profile = readTravelerProfile();
  const pickedNames = [
    profile.countryCode && new Intl.DisplayNames([uiLanguage], { type: "region" }).of(profile.countryCode),
    profile.ageGroup && messages.ageNames[profile.ageGroup],
    ...profile.interests.map((interest) => messages.interestNames[interest]),
    ...profile.conditions.map((condition) => messages.conditionNames[condition]),
  ].filter((name): name is string => Boolean(name));

  if (pickedNames.length === 0) {
    return null;
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">{messages.summaryLabel}</span>
      {pickedNames.map((name) => (
        <span key={name} className="animate-rise rounded-full bg-surface-muted px-3 py-1.5 text-sm">
          {name}
        </span>
      ))}
    </div>
  );
}
