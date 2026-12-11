"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/design/components/Button";
import { Chip } from "@/design/components/Chip";
import { Collapsible } from "@/design/components/Collapsible";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TextArea } from "@/design/components/TextArea";
import { TextInput } from "@/design/components/TextInput";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import {
  exampleVideoUrl,
  injectionExampleCaption,
  normalExampleCaption,
} from "./exampleCaptions";
import { toHeroSearchInput } from "@/features/home/toHeroSearchInput";
import { isYouTubeLink } from "./isYouTubeLink";

// 입력 오류 2종: 둘 다 빈 칸, 링크 모양 아님
type InputErrorKind = "emptyInput" | "invalidLink";

export interface VideoSearchFormValues {
  videoUrl: string;
  captionText: string;
}

interface VideoSearchFormProps {
  messages: TravelerMessages;
  // hero 첫 화면(56 입력 + 예시 칩), compact 결과 화면(44 입력, 캡션은 접힘)
  appearance: "hero" | "compact";
  formValues: VideoSearchFormValues;
  onFormValuesChanged: (formValues: VideoSearchFormValues) => void;
  isSubmitting: boolean;
  // 빈 칸은 null 로 전달
  onAnalysisRequested: (
    videoUrl: string | null,
    captionText: string | null,
  ) => void;
  // compact: 머리줄에 함께 놓는 로고, 가운데 메뉴 뒤 조작
  leading?: ReactNode;
  trailing?: ReactNode;
}

/** 입력 폼: 링크 입력 + 찾기 버튼 + 캡션 칸 + 예시 칩 (검증은 앱에서, 입력을 고치면 오류 해제) */
export function VideoSearchForm({
  messages,
  appearance,
  formValues,
  onFormValuesChanged,
  isSubmitting,
  onAnalysisRequested,
  leading,
  trailing,
}: VideoSearchFormProps) {
  const [inputErrorKind, setInputErrorKind] = useState<InputErrorKind | null>(
    null,
  );
  const isHero = appearance === "hero";

  const changeFormValues = (changedValues: Partial<VideoSearchFormValues>) => {
    onFormValuesChanged({ ...formValues, ...changedValues });
    setInputErrorKind(null);
  };

  const onFormSubmitted = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    // 한 칸에 링크 대신 장소 설명을 써도 받음
    const typed = toHeroSearchInput(formValues.videoUrl, isYouTubeLink);
    const trimmedCaption = formValues.captionText.trim();
    if ("problem" in typed && typed.problem === "unsupportedLink") {
      setInputErrorKind("invalidLink");
      return;
    }
    if ("problem" in typed && trimmedCaption === "") {
      setInputErrorKind("emptyInput");
      return;
    }
    setInputErrorKind(null);
    const typedInput = "problem" in typed ? null : typed;
    const captionText = [typedInput?.captionText, trimmedCaption].filter(Boolean).join("\n");
    onAnalysisRequested(typedInput?.videoUrl ?? null, captionText || null);
  };

  const inputErrorText =
    inputErrorKind === null
      ? null
      : inputErrorKind === "emptyInput"
        ? messages.emptyInputMessage
        : messages.invalidLinkMessage;

  const captionField = (
    <TextArea
      id={`caption-text-${appearance}`}
      rows={isHero ? 2 : 3}
      appearance={isHero ? "hero" : "outlined"}
      label={messages.captionLabel}
      isLabelHidden
      placeholder={messages.captionPlaceholder}
      value={formValues.captionText}
      disabled={isSubmitting}
      onChange={(changeEvent) =>
        changeFormValues({ captionText: changeEvent.target.value })
      }
    />
  );

  return (
    <form noValidate onSubmit={onFormSubmitted} className="flex flex-col gap-4">
      <div
        className={
          isHero
            ? "contents"
            : "flex flex-wrap items-center gap-3 rounded-panel border border-border bg-surface px-4 py-3 lg:px-6"
        }
      >
        {leading}
        <div
          className={
            isHero
              ? "flex flex-col gap-3 sm:flex-row sm:items-center"
              : "order-last flex w-full items-center gap-2 md:order-none md:ml-auto md:max-w-md md:flex-1"
          }
        >
          <div className="min-w-0 flex-1">
            <TextInput
              id={`video-url-${appearance}`}
              type="text"
              inputMode="url"
              appearance={isHero ? "hero" : "outlined"}
              aria-invalid={inputErrorKind === "invalidLink"}
              autoComplete="off"
              label={messages.urlInputLabel}
              isLabelHidden
              placeholder={messages.urlInputPlaceholder}
              value={formValues.videoUrl}
              disabled={isSubmitting}
              onChange={(changeEvent) =>
                changeFormValues({ videoUrl: changeEvent.target.value })
              }
            />
          </div>
          <Button type="submit" size={isHero ? "large" : "medium"} isLoading={isSubmitting}>
            {messages.findButton}
          </Button>
        </div>
        {trailing}
      </div>

      {isHero ? (
        captionField
      ) : (
        <div className="px-4 lg:px-6">
        <Collapsible
          summary={messages.captionToggleLabel}
          isInitiallyOpen={formValues.captionText !== ""}
        >
          <div className="p-1 pt-3">{captionField}</div>
        </Collapsible>
        </div>
      )}

      {isHero && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="label-caps">{messages.examplesLabel}</span>
          <Chip
            disabled={isSubmitting}
            onClick={() =>
              changeFormValues({ videoUrl: "", captionText: normalExampleCaption })
            }
          >
            {messages.exampleNormalLabel}
          </Chip>
          <Chip
            disabled={isSubmitting}
            onClick={() =>
              changeFormValues({
                videoUrl: "",
                captionText: injectionExampleCaption,
              })
            }
          >
            {messages.exampleInjectionLabel}
          </Chip>
          {exampleVideoUrl !== null && (
            <Chip
              disabled={isSubmitting}
              onClick={() =>
                changeFormValues({
                  videoUrl: exampleVideoUrl ?? "",
                  captionText: "",
                })
              }
            >
              {messages.exampleLinkLabel}
            </Chip>
          )}
        </div>
      )}

      {inputErrorText !== null ? (
        <InlineStatus tone="danger">{inputErrorText}</InlineStatus>
      ) : (
        isHero && (
          <p className="text-sm text-text-muted">{messages.eitherInputHint}</p>
        )
      )}
    </form>
  );
}
