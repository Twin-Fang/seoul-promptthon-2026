import { joinClassNames } from "@/design/joinClassNames";
import { heroSlides } from "./heroSlides";

interface HeroPagerProps {
  activeSlideIndex: number;
  slideLabel: string;
  onSlideSelected: (slideIndex: number) => void;
}

/** 히어로 아래 점 4개 알약 (Figma 231:408, 132x58): 지금 장은 큰 분홍, 나머지는 작은 흰 점 */
export function HeroPager({
  activeSlideIndex,
  slideLabel,
  onSlideSelected,
}: HeroPagerProps) {
  return (
    <div className="mx-auto mt-4 flex h-14.5 w-fit items-center rounded-full bg-surface-strong px-5.5">
      {heroSlides.map((slide, slideIndex) => {
        const isActive = slideIndex === activeSlideIndex;
        return (
          <button
            key={slide.slideKey}
            type="button"
            aria-label={`${slideLabel} ${slideIndex + 1}`}
            aria-current={isActive}
            onClick={() => onSlideSelected(slideIndex)}
            className="flex size-5.5 cursor-pointer items-center justify-center rounded-full transition-transform duration-(--seoulit-duration-fast) ease-spring hover:scale-150"
          >
            <span
              className={joinClassNames(
                "block rounded-full transition-all duration-(--seoulit-duration-base) ease-spring",
                isActive ? "size-4 bg-brand" : "size-3 bg-surface",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
