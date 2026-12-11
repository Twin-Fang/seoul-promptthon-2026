import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { floatingPillSurfaceClassName } from "@/design/floatingBarSurface";
import { joinClassNames } from "@/design/joinClassNames";
import { HeaderActions } from "./HeaderActions";
import { TravelerHomeLink } from "./TravelerHomeLink";

/** 여행자 하위 페이지 머리줄(좋아요, 장소): 위에 붙는 알약, 왼쪽 로고, 오른쪽 언어·좋아요 */
export function FloatingPageHeader() {
  return (
    <div className="sticky top-3 z-40 mx-auto mt-3 w-full max-w-result px-2 lg:top-8 lg:mt-8 lg:px-10">
      <header className={joinClassNames("flex h-18 items-center justify-between gap-4 px-4 sm:px-8", floatingPillSurfaceClassName)}>
        <TravelerHomeLink>
          <SeoulitLogo className="h-5 text-text lg:h-6" />
        </TravelerHomeLink>
        <HeaderActions />
      </header>
    </div>
  );
}
