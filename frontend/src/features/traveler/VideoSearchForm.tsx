"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/design/components/Button";
import { Chip } from "@/design/components/Chip";
import { Icon } from "@/design/components/Icon";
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
import { toSubmittedCaptionText } from "./toSubmittedCaptionText";

// 입력 오류 2종: 둘 다 빈 칸, 링크 모양 아님
type InputErrorKind = "emptyInput" | "invalidLink";

export interface VideoSearchFormValues {
  videoUrl: string;
  captionText: string;
}

interface VideoSearchFormProps {
  messages: TravelerMessages;
  // hero 첫 화면(56 입력 + 예시 칩), compact 결과 화면(44 입력)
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
  // compact: 분석 대기 중에는 입력 칸을 숨겨 로고 + 아이콘만 둠
  isInputHidden?: boolean;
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
  isInputHidden = false,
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
    // compact 는 캡션 칸이 없어 이전 값을 입력으로 치지 않음
    const trimmedCaption = isHero ? formValues.captionText.trim() : "";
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
    onAnalysisRequested(
      typedInput?.videoUrl ?? null,
      toSubmittedCaptionText({
        isHero,
        typedCaptionText: typedInput?.captionText,
        fieldCaptionText: formValues.captionText,
      }),
    );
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
    <form noValidate onSubmit={onFormSubmitted} className="flex w-full flex-col gap-4">
      <div
        className={
          isHero
            ? "contents"
            : "flex min-h-12 flex-wrap items-center gap-3"
        }
      >
        {leading}
        {isHero ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <TextInput
                id={`video-url-${appearance}`}
                type="text"
                inputMode="url"
                appearance="hero"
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
            <Button type="submit" size="large" isLoading={isSubmitting}>
              {messages.findButton}
            </Button>
          </div>
        ) : isInputHidden ? null : (
          // 결과 머리줄 입력 칸(시안): 높이 48, 회색 면, 모서리 8, 선 없음, 돋보기 + 안내 문구 + 안쪽 오른쪽 80x40 버튼
          <label
            htmlFor={`video-url-${appearance}`}
            className="seoulit-field order-last flex h-12 w-full min-w-0 items-center gap-3 rounded-control bg-surface-muted pl-3 pr-1 md:order-none md:ml-auto md:max-w-120 md:flex-1 2xl:ml-0 2xl:w-120 2xl:flex-none"
          >
            <span className="sr-only">{messages.urlInputLabel}</span>
            {/* 360 에서 러시아어 안내 문구까지 들어가도록 좁은 폭에서는 돋보기를 접음 */}
            <Icon name="search" className="hidden size-5 text-text-muted sm:block" />
            <input
              id={`video-url-${appearance}`}
              type="text"
              inputMode="url"
              aria-invalid={inputErrorKind === "invalidLink"}
              autoComplete="off"
              placeholder={messages.compactInputShortPlaceholder}
              aria-label={messages.compactInputPlaceholder}
              value={formValues.videoUrl}
              disabled={isSubmitting}
              onChange={(changeEvent) =>
                changeFormValues({ videoUrl: changeEvent.target.value })
              }
              className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-text placeholder:text-text-muted disabled:opacity-60"
            />
            {/* 입력 전 연한 분홍, 입력하면 진한 분홍 */}
            <button
              type="submit"
              aria-busy={isSubmitting}
              disabled={isSubmitting}
              className={`h-10 min-w-20 shrink-0 whitespace-nowrap rounded-tag px-3 text-sm font-semibold text-on-accent transition-colors duration-(--seoulit-duration-fast) ${
                formValues.videoUrl.trim() === "" ? "bg-accent-soft" : "bg-accent hover:bg-accent-hover"
              }`}
            >
              {messages.compactAnalyzeButton}
            </button>
          </label>
        )}
        {trailing}
      </div>

      {/* 결과 시안의 머리줄은 링크 입력만 보여 준다. */}
      {isHero && captionField}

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
