import { joinClassNames } from "@/design/joinClassNames";
import { heroSlides } from "./heroSlides";

interface HeroPagerProps {
  activeSlideIndex: number;
  slideLabel: string;
  onSlideSelected: (slideIndex: number) => void;
}

/** 히어로 아래 점 4개: 지금 장은 크고 분홍 */
export function HeroPager({
  activeSlideIndex,
  slideLabel,
  onSlideSelected,
}: HeroPagerProps) {
  return (
    <div className="mx-auto mt-3 flex w-fit items-center rounded-full bg-surface-muted px-4 py-1">
      {heroSlides.map((slide, slideIndex) => {
        const isActive = slideIndex === activeSlideIndex;
        return (
          <button
            key={slide.slideKey}
            type="button"
            aria-label={`${slideLabel} ${slideIndex + 1}`}
            aria-current={isActive}
            onClick={() => onSlideSelected(slideIndex)}
            className="flex size-8 cursor-pointer items-center justify-center rounded-full transition-transform duration-(--seoulit-duration-fast) ease-spring hover:scale-150"
          >
            <span
              className={joinClassNames(
                "block rounded-full transition-all duration-(--seoulit-duration-base) ease-spring",
                isActive ? "size-3.5 bg-brand" : "size-2.5 bg-border-strong",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
