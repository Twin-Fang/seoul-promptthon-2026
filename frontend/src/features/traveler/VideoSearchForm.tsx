"use client";

import { useState, type FormEvent } from "react";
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
import { isYouTubeLink } from "./isYouTubeLink";

// 입력 오류 2종: 둘 다 빈 칸, 링크 모양 아님
type InputErrorKind = "emptyInput" | "invalidLink";

export interface VideoSearchFormValues {
  videoUrl: string;
  captionText: string;
}

interface VideoSearchFormProps {
  messages: TravelerMessages;
  // hero 첫 화면(56 알약 + 예시 칩), compact 결과 화면(44 알약, 캡션은 접힘)
  appearance: "hero" | "compact";
  formValues: VideoSearchFormValues;
  onFormValuesChanged: (formValues: VideoSearchFormValues) => void;
  isSubmitting: boolean;
  // 빈 칸은 null 로 전달
  onAnalysisRequested: (
    videoUrl: string | null,
    captionText: string | null,
  ) => void;
}

/** 입력 폼: 링크 알약 + 찾기 버튼 + 캡션 칸 + 예시 칩 (검증은 앱에서, 입력을 고치면 오류 해제) */
export function VideoSearchForm({
  messages,
  appearance,
  formValues,
  onFormValuesChanged,
  isSubmitting,
  onAnalysisRequested,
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
    const trimmedUrl = formValues.videoUrl.trim();
    const trimmedCaption = formValues.captionText.trim();
    if (trimmedUrl === "" && trimmedCaption === "") {
      setInputErrorKind("emptyInput");
      return;
    }
    if (trimmedUrl !== "" && !isYouTubeLink(trimmedUrl)) {
      setInputErrorKind("invalidLink");
      return;
    }
    setInputErrorKind(null);
    onAnalysisRequested(
      trimmedUrl === "" ? null : trimmedUrl,
      trimmedCaption === "" ? null : trimmedCaption,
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
    <form noValidate onSubmit={onFormSubmitted} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex-1">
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
        <Button
          type="submit"
          size={isHero ? "large" : "medium"}
          isLoading={isSubmitting}
        >
          {messages.findButton}
        </Button>
      </div>

      {isHero ? (
        captionField
      ) : (
        <Collapsible
          summary={messages.captionToggleLabel}
          isInitiallyOpen={formValues.captionText !== ""}
        >
          <div className="p-1 pt-3">{captionField}</div>
        </Collapsible>
      )}

      {isHero && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-base text-text">{messages.examplesLabel}</span>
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
