"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/design/components/Button";
import { InlineStatus } from "@/design/components/InlineStatus";
import { TextArea } from "@/design/components/TextArea";
import { TextInput } from "@/design/components/TextInput";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import {
  injectionExampleCaption,
  normalExampleCaption,
} from "./exampleCaptions";
import { isYouTubeLink } from "./isYouTubeLink";

// 입력 오류 2종: 둘 다 빈 칸, 링크 모양 아님
type InputErrorKind = "emptyInput" | "invalidLink";

interface VideoSearchFormProps {
  messages: TravelerMessages;
  isSubmitting: boolean;
  // 빈 칸은 null 로 전달
  onAnalysisRequested: (
    videoUrl: string | null,
    captionText: string | null,
  ) => void;
}

/** 입력 폼: YouTube 링크, 캡션 붙여넣기, 예시 2개, 찾기 버튼 (검증은 앱에서, 입력을 고치면 오류 해제) */
export function VideoSearchForm({
  messages,
  isSubmitting,
  onAnalysisRequested,
}: VideoSearchFormProps) {
  const [videoUrl, setVideoUrl] = useState("");
  const [captionText, setCaptionText] = useState("");
  const [inputErrorKind, setInputErrorKind] = useState<InputErrorKind | null>(
    null,
  );

  const onFormSubmitted = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const trimmedUrl = videoUrl.trim();
    const trimmedCaption = captionText.trim();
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

  // 예시는 캡션만으로 분석되도록 링크 칸을 비움
  const onExampleSelected = (exampleCaption: string) => {
    setVideoUrl("");
    setCaptionText(exampleCaption);
    setInputErrorKind(null);
  };

  const inputErrorText =
    inputErrorKind === null
      ? null
      : inputErrorKind === "emptyInput"
        ? messages.emptyInputMessage
        : messages.invalidLinkMessage;

  return (
    <form
      noValidate
      onSubmit={onFormSubmitted}
      className="rounded-xl border border-border bg-surface p-5 shadow-raised sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextInput
            id="video-url"
            type="text"
            inputMode="url"
            aria-invalid={inputErrorKind === "invalidLink"}
            autoComplete="off"
            label={messages.urlInputLabel}
            placeholder={messages.urlInputPlaceholder}
            value={videoUrl}
            disabled={isSubmitting}
            onChange={(changeEvent) => {
              setVideoUrl(changeEvent.target.value);
              setInputErrorKind(null);
            }}
          />
        </div>
        <Button
          type="submit"
          isLoading={isSubmitting}
          className="h-12 sm:w-40"
        >
          {messages.findButton}
        </Button>
      </div>

      <div className="mt-5">
        <TextArea
          id="caption-text"
          rows={4}
          label={messages.captionLabel}
          placeholder={messages.captionPlaceholder}
          value={captionText}
          disabled={isSubmitting}
          onChange={(changeEvent) => {
            setCaptionText(changeEvent.target.value);
            setInputErrorKind(null);
          }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-text-muted">
          {messages.examplesLabel}
        </span>
        <Button
          variant="secondary"
          size="small"
          disabled={isSubmitting}
          onClick={() => onExampleSelected(normalExampleCaption)}
        >
          {messages.exampleNormalLabel}
        </Button>
        <Button
          variant="secondary"
          size="small"
          disabled={isSubmitting}
          onClick={() => onExampleSelected(injectionExampleCaption)}
        >
          {messages.exampleInjectionLabel}
        </Button>
      </div>

      <div className="mt-3">
        {inputErrorText !== null ? (
          <InlineStatus tone="danger">{inputErrorText}</InlineStatus>
        ) : (
          <p className="text-xs text-text-subtle">{messages.eitherInputHint}</p>
        )}
      </div>
    </form>
  );
}
