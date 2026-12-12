import type { ReactNode } from "react";
import type { UiLanguage } from "@/core/uiLanguages";
import { SeoulitFlowerMark } from "@/design/components/SeoulitFlowerMark";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { HeaderActions } from "@/features/shared/HeaderActions";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { HeroBackground } from "./HeroBackground";
import { HeroPager } from "./HeroPager";
import { heroSlides } from "./heroSlides";
import { HomeInspirations } from "./HomeInspirations";
import { useSlideRotation } from "./useSlideRotation";

interface HomeHeroProps {
  messages: LandingMessages;
  // 검색창 자리
  searchBar: ReactNode;
  uiLanguage: UiLanguage;
}

/** 히어로: 사진 판(로고·언어 > 제목 > 검색창 > 추천 입력) + 아래 점 (Figma 231:320, 1920 기준 수치는 2xl) */
export function HomeHero({
  messages,
  searchBar,
  uiLanguage,
}: HomeHeroProps) {
  const { activeSlideIndex, setActiveSlideIndex } = useSlideRotation(
    heroSlides.length,
  );

  return (
    <div className="p-2.5">
      <section className="relative flex min-h-[max(40rem,calc(100svh-1rem))] flex-col overflow-hidden rounded-card text-on-photo sm:rounded-hero">
        <HeroBackground activeSlideIndex={activeSlideIndex} />

        <header className="relative z-10 flex items-center justify-between gap-4 px-6 pt-7 sm:px-10 2xl:px-15.5 2xl:pt-12">
          <span className="flex items-center gap-2.5">
            <SeoulitFlowerMark className="size-7 sm:size-8" />
            <SeoulitLogo className="h-5 sm:h-6" />
          </span>
          <HeaderActions tone="onPhoto" />
        </header>

        <div className="relative flex flex-col items-center px-4 pt-16 text-center 2xl:pt-34.75">
          <h1 className="animate-rise text-heading font-bold! tracking-tight lg:text-banner">
            {messages.heroTitleLines[0]}
            <br />
            {messages.heroTitleLines[1]}
          </h1>
          <p
            className="seoulit-stagger mt-5 max-w-prose animate-rise text-base leading-snug sm:text-lg 2xl:mt-12.25 2xl:max-w-none 2xl:leading-none"
            style={{ ["--seoulit-stagger-order" as string]: 2 }}
          >
            {messages.heroLead}
          </p>
          <div
            className="seoulit-stagger mt-6 flex w-full animate-rise justify-center"
            style={{ ["--seoulit-stagger-order" as string]: 4 }}
          >
            {searchBar}
          </div>
        </div>

        <div className="relative mt-auto flex flex-col items-center px-4 pt-10 pb-14 2xl:pb-49">
          {/* 추천이 늦게 뜨거나 없어도 높이가 변하지 않게 자리를 확보 (모바일 알약 2줄, 넓은 화면 1줄) */}
          <div className="flex min-h-33.5 flex-col items-center gap-6 sm:min-h-20.5">
            <HomeInspirations title={messages.inspirationTitle} uiLanguage={uiLanguage} />
          </div>
        </div>
      </section>

      <HeroPager
        activeSlideIndex={activeSlideIndex}
        slideLabel={messages.heroSlideLabel}
        onSlideSelected={setActiveSlideIndex}
      />
    </div>
  );
}
