import type { ReactNode } from "react";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { HeroBackground } from "./HeroBackground";
import { HeroPager } from "./HeroPager";
import { heroSlides } from "./heroSlides";
import { useSlideRotation } from "./useSlideRotation";

interface HomeHeroProps {
  messages: LandingMessages;
  languageButtonLabel: string;
  onLanguageToggleRequested: () => void;
  // 검색창 자리
  searchBar: ReactNode;
  onInspirationSelected: (query: string | null) => void;
}

/** 히어로: 사진 판(로고·언어 > 제목 > 검색창 > 추천 입력) + 아래 점 (Figma 231:320, 1920 기준 수치는 2xl) */
export function HomeHero({
  messages,
  languageButtonLabel,
  onLanguageToggleRequested,
  searchBar,
  onInspirationSelected,
}: HomeHeroProps) {
  const { activeSlideIndex, setActiveSlideIndex } = useSlideRotation(
    heroSlides.length,
  );

  return (
    <div className="p-2.5">
      <section className="relative flex min-h-[max(40rem,calc(100svh-1rem))] flex-col overflow-hidden rounded-card text-on-photo sm:rounded-hero">
        <HeroBackground activeSlideIndex={activeSlideIndex} />

        <header className="relative flex items-center justify-between gap-4 px-6 pt-7 sm:px-10 2xl:px-15.5 2xl:pt-12">
          <SeoulitLogo className="h-5 sm:h-6" />
          <button
            type="button"
            onClick={onLanguageToggleRequested}
            className="h-11 cursor-pointer rounded-control border border-on-photo px-5 text-sm font-semibold uppercase 2xl:h-12 2xl:w-31.25 2xl:px-0 2xl:text-lg transition-all duration-(--seoulit-duration-base) ease-spring hover:scale-105 hover:bg-field-on-photo hover:text-field-on-photo-text active:scale-95"
          >
            {languageButtonLabel}
          </button>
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

        <div className="relative mt-auto flex flex-col items-center gap-6 px-4 pt-10 pb-14 2xl:pb-49">
          <p className="text-base leading-none sm:text-lg">{messages.inspirationTitle}</p>
          <ul className="flex flex-wrap justify-center gap-3">
            {messages.inspirations.map((inspiration, inspirationIndex) => (
              <li
                key={inspiration.label}
                className="seoulit-stagger animate-rise"
                style={{ ["--seoulit-stagger-order" as string]: 6 + inspirationIndex }}
              >
                <button
                  type="button"
                  onClick={() => onInspirationSelected(inspiration.query)}
                  className="h-10 cursor-pointer rounded-full border border-on-photo bg-on-photo-glass px-5.75 text-base leading-none backdrop-blur-[1.875rem] sm:text-lg transition-all duration-(--seoulit-duration-base) ease-spring hover:-translate-y-1 hover:scale-105 hover:bg-field-on-photo hover:text-field-on-photo-text hover:shadow-float active:scale-95"
                >
                  {inspiration.label}
                </button>
              </li>
            ))}
          </ul>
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
