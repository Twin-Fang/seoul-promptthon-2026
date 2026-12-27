"use client";

import { useRef, useState } from "react";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { isYouTubeLink } from "../traveler/isYouTubeLink";
import { HeroSearchBar } from "./HeroSearchBar";
import { HomeHero } from "./HomeHero";
import { HomeScrollHeader } from "./HomeScrollHeader";
import { McpFlowSection } from "./McpFlowSection";
import { MethodSection } from "./MethodSection";
import { PublicDataSection } from "./PublicDataSection";
import { toHeroSearchInput } from "./toHeroSearchInput";

interface HomeLandingProps {
  messages: TravelerMessages;
  // 없으면(서버 렌더) 검색 버튼이 꺼진 틀만
  onSearchRequested?: (videoUrl: string | null, captionText: string | null) => void;
}

/** 홈 화면: 히어로 검색 > 찾는 방법 > MCP 확인 흐름 > 공공데이터 */
export function HomeLanding({
  messages,
  onSearchRequested,
}: HomeLandingProps) {
  const [query, setQuery] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const landingMessages = messages.landing;

  const onQueryChanged = (nextQuery: string) => {
    setQuery(nextQuery);
    setErrorText(null);
  };

  // 키워드 알약 선택: 글 분석을 새로 만들지 않고 검색창에 채워 그 자리로 이동 (실행은 사용자가 누름)
  const onSuggestionSelected = (suggestion: string) => {
    onQueryChanged(suggestion);
    window.scrollTo({ top: 0, behavior: "smooth" });
    inputRef.current?.focus({ preventScroll: true });
  };

  const onSubmitted = () => {
    const searchInput = toHeroSearchInput(query, isYouTubeLink);
    if ("problem" in searchInput) {
      setErrorText(
        searchInput.problem === "empty"
          ? messages.emptyInputMessage
          : landingMessages.unsupportedLinkError,
      );
      return;
    }
    onSearchRequested?.(searchInput.videoUrl, searchInput.captionText);
  };

  return (
    <>
      <HomeScrollHeader />
      <HomeHero
        messages={landingMessages}
        uiLanguage={messages.uiLanguage}
        searchBar={
          <HeroSearchBar
            messages={landingMessages}
            shortPlaceholder={messages.compactInputShortPlaceholder}
            query={query}
            errorText={errorText}
            isReady={onSearchRequested !== undefined}
            inputRef={inputRef}
            onQueryChanged={onQueryChanged}
            onSubmitted={onSubmitted}
          />
        }
      />
      <MethodSection
        messages={landingMessages}
        onSuggestionSelected={onSuggestionSelected}
      />
      <McpFlowSection uiLanguage={messages.uiLanguage} />
      <PublicDataSection messages={landingMessages} />
    </>
  );
}
