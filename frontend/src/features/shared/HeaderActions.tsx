"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LIKES_PATH } from "@/core/routes";
import { useUiLanguage } from "@/core/useUiLanguage";
import { Icon } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";
import { headerMessages } from "@/i18n/headerMessages";
import { LanguageMenu } from "./LanguageMenu";

/** 머리줄 오른쪽: 언어(지구본) + 좋아요(하트), 아이콘 칸 40, 간격 8 */
export function HeaderActions({ tone = "brand" }: { tone?: "brand" | "onPhoto" }) {
  const [uiLanguage] = useUiLanguage();
  // 결과 주소는 주소만 바꾼 상태라 좋아요 화면 여부만 확인
  const isLikesPage = usePathname() === LIKES_PATH;
  const iconButtonClassName = joinClassNames(
    "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform duration-(--seoulit-duration-fast) hover:scale-110 active:scale-95",
    tone === "onPhoto" ? "text-on-photo" : "text-brand",
  );
  return (
    <div className="flex items-center gap-2">
      <LanguageMenu buttonClassName={iconButtonClassName} />
      <Link
        href={LIKES_PATH}
        aria-label={headerMessages[uiLanguage].likesLabel}
        aria-current={isLikesPage ? "page" : undefined}
        className={iconButtonClassName}
      >
        <Icon name="heart" strokeWidth={1.5} className="size-7" />
      </Link>
    </div>
  );
}
