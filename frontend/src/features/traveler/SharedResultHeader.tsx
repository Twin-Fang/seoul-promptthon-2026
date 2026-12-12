"use client";

import { useRouter } from "next/navigation";
import { useState, type Ref } from "react";
import { HOME_PATH } from "@/core/routes";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import { ThemeToggle } from "@/design/components/ThemeToggle";
import { toFloatingBarSurfaceClassName } from "@/design/floatingBarSurface";
import { HeaderActions } from "@/features/shared/HeaderActions";
import { TravelerHomeLink } from "@/features/shared/TravelerHomeLink";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { VideoSearchForm, type VideoSearchFormValues } from "./VideoSearchForm";

const EMPTY_FORM_VALUES: VideoSearchFormValues = { videoUrl: "", captionText: "" };

interface SharedResultHeaderProps {
  messages: TravelerMessages;
  // 결과 구역 탭이 그려질 자리
  menuSlotRef: Ref<HTMLDivElement>;
}

/** 공유·칩 진입 결과의 머리줄: 링크로 직접 분석한 결과 화면과 같은 검색창 포함, 제출하면 홈 주소의 ?url=, ?text= 로 새 분석 시작 */
export function SharedResultHeader({ messages, menuSlotRef }: SharedResultHeaderProps) {
  const router = useRouter();
  const [formValues, setFormValues] = useState<VideoSearchFormValues>(EMPTY_FORM_VALUES);

  const onAnalysisRequested = (videoUrl: string | null, captionText: string | null) => {
    const query = new URLSearchParams();
    if (videoUrl !== null) {
      query.set("url", videoUrl);
    }
    if (captionText !== null) {
      query.set("text", captionText);
    }
    router.push(`${HOME_PATH}?${query.toString()}`);
  };

  return (
    <div className="z-40 mx-auto w-full max-w-result px-4 py-3 sm:px-10 lg:sticky lg:top-8 lg:py-0">
      <div className={`w-full px-4 py-3 sm:px-8 lg:flex lg:min-h-18 lg:items-center lg:py-0 ${toFloatingBarSurfaceClassName(true)}`}>
        <VideoSearchForm
          messages={messages}
          appearance="compact"
          formValues={formValues}
          onFormValuesChanged={setFormValues}
          isSubmitting={false}
          onAnalysisRequested={onAnalysisRequested}
          leading={
            <>
              <TravelerHomeLink>
                <SeoulitLogo className="h-5 text-text" />
              </TravelerHomeLink>
              <div
                ref={menuSlotRef}
                className="order-last w-full min-w-0 2xl:order-none 2xl:flex 2xl:w-auto 2xl:flex-1 2xl:justify-center"
              />
            </>
          }
          trailing={
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <ThemeToggle label={messages.themeToggleLabel} />
              <HeaderActions />
            </div>
          }
        />
      </div>
    </div>
  );
}
