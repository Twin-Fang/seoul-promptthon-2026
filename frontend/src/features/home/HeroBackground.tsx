import Image from "next/image";
import { joinClassNames } from "@/design/joinClassNames";
import { heroSlides } from "./heroSlides";

/** 히어로 배경: 겹쳐 둔 사진 중 현재 장만 보이고 천천히 줌아웃 (시안은 사진 위에 막 없음) */
export function HeroBackground({ activeSlideIndex }: { activeSlideIndex: number }) {
  return (
    <div aria-hidden className="absolute inset-0">
      {heroSlides.map((slide, slideIndex) => {
        const isActive = slideIndex === activeSlideIndex;
        return (
          <div
            key={slide.slideKey}
            className={joinClassNames(
              "absolute inset-0 transition-opacity duration-1000 ease-out",
              isActive ? "opacity-100" : "opacity-0",
            )}
          >
            <Image
              src={slide.imageSource}
              alt=""
              fill
              unoptimized
              priority={slideIndex === 0}
              sizes="100vw"
              className={joinClassNames(
                "object-cover",
                slide.focusClassName,
                isActive && "animate-ken-burns",
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
