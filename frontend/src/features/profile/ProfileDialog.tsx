"use client";

import { useState } from "react";
import type { UiLanguage } from "@/api/seoulitApiTypes";
import { PRIVACY_POLICY_PATH } from "@/core/routes";
import { Button } from "@/design/components/Button";
import { Icon } from "@/design/components/Icon";
import { Modal } from "@/design/components/Modal";
import { joinClassNames } from "@/design/joinClassNames";
import { getProfileMessages } from "@/i18n/profileMessages";
import { ChoiceGroup } from "./ChoiceGroup";
import {
  AGE_GROUPS,
  COUNTRY_CODES,
  emptyTravelerProfile,
  GENDERS,
  INTERESTS,
  toggleInList,
  toggleSingle,
  TRAVEL_CONDITIONS,
  type CountryCode,
} from "./travelerProfile";
import {
  markProfileDialogAnswered,
  readTravelerProfile,
  shareTravelerProfile,
  writeTravelerProfile,
} from "./travelerProfileStorage";

interface ProfileDialogProps {
  isOpen: boolean;
  uiLanguage: UiLanguage;
  // 분석 시작 (저장하기·건너뛰기 공통)
  onConfirmed: () => void;
  // 닫기: 검색 취소
  onCloseRequested: () => void;
}

/** 분석 전 "내 정보 입력" 창: 국적 > 연령대 > 성별 > 관심사 > 여행 조건 (모두 선택 사항, 동의한 경우만 서버 전송) */
export function ProfileDialog({ isOpen, uiLanguage, onConfirmed, onCloseRequested }: ProfileDialogProps) {
  const messages = getProfileMessages(uiLanguage);
  // 지난번에 고른 값으로 시작 (서버 렌더에서는 빈 값)
  const [profile, setProfile] = useState(() =>
    typeof window === "undefined" ? emptyTravelerProfile : readTravelerProfile(),
  );
  // 동의는 저장할 때마다 직접 체크 (기본 해제)
  const [isConsentGiven, setIsConsentGiven] = useState(false);
  const countryNames = new Intl.DisplayNames([uiLanguage], { type: "region" });

  const onSavePressed = () => {
    writeTravelerProfile(profile);
    markProfileDialogAnswered();
    if (isConsentGiven) {
      void shareTravelerProfile(profile);
    }
    onConfirmed();
  };

  const onSkipPressed = () => {
    markProfileDialogAnswered();
    onConfirmed();
  };

  return (
    <Modal
      isOpen={isOpen}
      size="large"
      title={messages.title}
      description={messages.description}
      closeLabel={messages.closeLabel}
      onCloseRequested={onCloseRequested}
      footer={
        <>
          {/* 건너뛰기: 이번에 고른 값은 저장하지 않고 분석 */}
          <Button
            variant="outline"
            size="large"
            className="h-16! rounded-button! border-border-strong! px-5! text-lg! font-medium!"
            onClick={onSkipPressed}
          >
            {messages.skipButton}
          </Button>
          <Button
            size="large"
            className="h-16! flex-1 rounded-button! bg-brand! text-lg! hover:bg-accent! sm:w-[10.625rem] sm:flex-none"
            onClick={onSavePressed}
          >
            {messages.saveButton}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-7">
        <label className="flex animate-rise flex-col gap-2.5">
          <span className="text-base font-semibold">{messages.countryLabel}</span>
          <span className="relative">
            <select
              value={profile.countryCode ?? ""}
              onChange={(event) =>
                setProfile({ ...profile, countryCode: (event.target.value || null) as CountryCode | null })
              }
              className={joinClassNames(
                "seoulit-field h-16 w-full cursor-pointer appearance-none rounded-field border border-border bg-surface pr-14 pl-6 text-base transition-colors hover:border-border-strong",
                profile.countryCode === null && "text-text-muted",
              )}
            >
              <option value="">{messages.countryNone}</option>
              {COUNTRY_CODES.map((countryCode) => (
                <option key={countryCode} value={countryCode}>
                  {countryNames.of(countryCode)}
                </option>
              ))}
            </select>
            <Icon
              name="chevronDown"
              className="pointer-events-none absolute top-1/2 right-6 size-5 -translate-y-1/2 text-text-muted"
            />
          </span>
        </label>
        <ChoiceGroup
          order={1}
          legend={messages.ageLabel}
          options={AGE_GROUPS}
          nameByValue={messages.ageNames}
          selectedValues={profile.ageGroup === null ? [] : [profile.ageGroup]}
          onPressed={(value) => setProfile({ ...profile, ageGroup: toggleSingle(profile.ageGroup, value) })}
        />
        <ChoiceGroup
          order={2}
          legend={messages.genderLabel}
          options={GENDERS}
          nameByValue={messages.genderNames}
          selectedValues={profile.gender === null ? [] : [profile.gender]}
          onPressed={(value) => setProfile({ ...profile, gender: toggleSingle(profile.gender, value) })}
        />
        <ChoiceGroup
          order={3}
          legend={messages.interestLabel}
          options={INTERESTS}
          nameByValue={messages.interestNames}
          selectedValues={profile.interests}
          onPressed={(value) => setProfile({ ...profile, interests: toggleInList(profile.interests, value) })}
        />
        <ChoiceGroup
          order={4}
          legend={messages.conditionLabel}
          options={TRAVEL_CONDITIONS}
          nameByValue={messages.conditionNames}
          selectedValues={profile.conditions}
          onPressed={(value) => setProfile({ ...profile, conditions: toggleInList(profile.conditions, value) })}
        />
        <p className="-mt-1 rounded-notice bg-surface-muted p-4 text-base leading-tight whitespace-pre-line text-text-muted">
          {messages.privacyNotice}
        </p>
        <div className="-mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <label className="flex cursor-pointer items-center gap-3 text-base font-medium">
            <input
              type="checkbox"
              checked={isConsentGiven}
              onChange={(event) => setIsConsentGiven(event.target.checked)}
              className="size-5 shrink-0 cursor-pointer accent-brand"
            />
            {messages.consentLabel}
          </label>
          {/* 새 창: 입력하던 값 유지 (링크는 label 밖이라 눌러도 체크가 안 바뀜) */}
          <a
            href={PRIVACY_POLICY_PATH}
            target="_blank"
            rel="noopener"
            className="text-sm text-text-muted underline underline-offset-4 hover:text-accent-text"
          >
            {messages.privacyPolicyLink}
          </a>
        </div>
      </div>
    </Modal>
  );
}
