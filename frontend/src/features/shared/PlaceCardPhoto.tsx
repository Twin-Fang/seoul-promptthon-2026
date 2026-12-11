"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/design/components/Icon";
import { joinClassNames } from "@/design/joinClassNames";

// 카드 흰 버튼·분홍 버튼 공통 모양 (130x44, 모서리 8)
export const cardButtonClassName =
  "flex h-11 cursor-pointer items-center justify-center rounded-control px-5 text-base font-semibold tracking-heading whitespace-nowrap sm:min-w-32.5";
export const cardPlainButtonClassName = `${cardButtonClassName} bg-surface text-text hover:text-brand`;

interface PlaceCardPhotoProps {
  imageUrl: string | null | undefined;
  iconName: IconName;
  // 사진 없을 때 색 판
  fallbackClassName: string;
  // 분류 칩 문구 (없으면 생략)
  chipText: string | null;
  // 하트
  children: ReactNode;
  className?: string;
}

/** 카드 사진 칸: 사진(없거나 실패하면 색 판 + 아이콘), 왼쪽 위 분류 칩, 오른쪽 아래 하트 */
export function PlaceCardPhoto({ imageUrl, iconName, fallbackClassName, chipText, children, className }: PlaceCardPhotoProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  return (
    <div className={joinClassNames("relative shrink-0 overflow-hidden", className)}>
      {imageUrl && imageUrl !== failedImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedImageUrl(imageUrl)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span aria-hidden className={joinClassNames("absolute inset-0 flex items-center justify-center text-on-photo", fallbackClassName)}>
          <Icon name={iconName} className="size-10" />
        </span>
      )}
      {chipText && (
        <span className="absolute top-6 left-6 flex h-8.5 items-center rounded-full bg-surface/60 px-6 text-base font-semibold text-text backdrop-blur-[2.5rem]">
          {chipText}
        </span>
      )}
      {children}
    </div>
  );
}
