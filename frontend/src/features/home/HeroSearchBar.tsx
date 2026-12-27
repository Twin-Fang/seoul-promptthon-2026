import type { FormEvent, RefObject } from "react";
import { joinClassNames } from "@/design/joinClassNames";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { useFittingPlaceholder } from "./useFittingPlaceholder";

interface HeroSearchBarProps {
  messages: LandingMessages;
  // 긴 안내 문구가 칸에 안 들어가는 폭에서 대신 보이는 짧은 문구
  shortPlaceholder: string;
  query: string;
  errorText: string | null;
  // 브라우저 준비 전(서버 렌더)에는 false
  isReady: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onQueryChanged: (query: string) => void;
  onSubmitted: () => void;
}

/** 사진 위 흰 검색창: 입력이 비면 옅은 분홍, 쓰면 진해지는 분석 버튼 */
export function HeroSearchBar({
  messages,
  shortPlaceholder,
  query,
  errorText,
  isReady,
  inputRef,
  onQueryChanged,
  onSubmitted,
}: HeroSearchBarProps) {
  const { placeholder, isMeasured } = useFittingPlaceholder(
    inputRef,
    messages.searchPlaceholder,
    shortPlaceholder,
  );
  const canSubmit = isReady && query.trim() !== "";
  const onFormSubmitted = (event: FormEvent) => {
    event.preventDefault();
    if (canSubmit) {
      onSubmitted();
    }
  };

  return (
    <form onSubmit={onFormSubmitted} noValidate className="w-full max-w-226.75">
      <div className="seoulit-field flex items-center gap-2 rounded-field border border-field-on-photo-border bg-field-on-photo p-0.75 shadow-float transition-transform duration-(--seoulit-duration-base) ease-spring hover:scale-[1.01] focus-within:scale-[1.025]">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => onQueryChanged(event.target.value)}
          placeholder={placeholder}
          aria-label={messages.searchLabel}
          aria-invalid={errorText !== null}
          className={joinClassNames(
            "h-14 min-w-0 flex-1 rounded-field bg-transparent px-3 text-base text-field-on-photo-text sm:px-5 sm:text-lg 2xl:h-16 2xl:px-8 2xl:text-input",
            isMeasured ? "placeholder:text-field-on-photo-hint" : "placeholder:text-transparent",
          )}
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className={joinClassNames(
            "seoulit-shine h-14 shrink-0 rounded-button px-3 text-base font-semibold text-on-photo transition-all duration-(--seoulit-duration-base) ease-spring sm:px-7 sm:text-lg 2xl:h-16 2xl:w-30 2xl:px-0 2xl:text-input",
            canSubmit
              ? "cursor-pointer bg-brand hover:scale-[1.04] hover:bg-accent-hover active:scale-95"
              : "bg-accent-soft",
          )}
        >
          {messages.searchButton}
        </button>
      </div>
      {errorText !== null && (
        <p
          role="alert"
          className="mx-auto mt-3 w-fit animate-rise rounded-full bg-field-on-photo px-4 py-1.5 text-sm font-semibold text-field-on-photo-text"
        >
          {errorText}
        </p>
      )}
    </form>
  );
}
