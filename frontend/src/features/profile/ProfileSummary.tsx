"use client";

import { useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { Button } from "@/design/components/Button";
import { getProfileMessages } from "@/i18n/profileMessages";
import { getResultMessages } from "@/i18n/ResultMessages";
import { ProfileDialog } from "./ProfileDialog";
import { readTravelerProfile } from "./travelerProfileStorage";

/** 결과 화면의 내 정보 상자: 내 정보, 관심사, 여행 조건 + 수정 */
export function ProfileSummary({ uiLanguage }: { uiLanguage: UiLanguage }) {
  const messages = getProfileMessages(uiLanguage);
  const resultMessages = getResultMessages(uiLanguage);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const profile = readTravelerProfile();

  const toRowText = (names: Array<string | null | undefined>) =>
    names.filter(Boolean).join(", ") || messages.countryNone;
  const rows = [
    {
      label: resultMessages.profileRowLabel,
      text: toRowText([
        profile.countryCode && new Intl.DisplayNames([uiLanguage], { type: "region" }).of(profile.countryCode),
        profile.ageGroup && messages.ageNames[profile.ageGroup],
        profile.gender && messages.genderNames[profile.gender],
      ]),
    },
    {
      label: messages.interestLabel,
      text: toRowText(profile.interests.map((interest) => messages.interestNames[interest])),
    },
    {
      label: messages.conditionLabel,
      text: toRowText(profile.conditions.map((condition) => messages.conditionNames[condition])),
    },
  ];

  return (
    <div className="flex flex-col gap-3 rounded-notice bg-surface-muted p-4 sm:flex-row sm:items-end sm:justify-between">
      <dl className="grid min-w-0 grid-cols-[minmax(4.3125rem,auto)_1fr] gap-x-4 gap-y-6 text-base leading-4 font-semibold tracking-compact">
        {rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-text">{row.label}</dt>
            <dd className="min-w-0 break-words text-text-subtitle">{row.text}</dd>
          </div>
        ))}
      </dl>
      <Button
        variant="outline"
        size="small"
        className="h-10.5! w-19.5 self-end rounded-control! border-text/30! bg-surface! text-base! tracking-compact"
        onClick={() => setIsDialogOpen(true)}
      >
        {resultMessages.editProfileButton}
      </Button>
      {isDialogOpen && (
        <ProfileDialog
          isOpen
          uiLanguage={uiLanguage}
          onConfirmed={() => setIsDialogOpen(false)}
          onCloseRequested={() => setIsDialogOpen(false)}
        />
      )}
    </div>
  );
}
