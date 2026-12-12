"use client";

import Link from "next/link";
import { fetchInspirations } from "@/api/seoulitApiClient";
import { toSharedResultPath } from "@/core/routes";
import type { UiLanguage } from "@/core/uiLanguages";
import { useCachedRequest } from "../traveler/usePlaceInfo";
import { toInspirationLabel } from "./toInspirationLabel";

// 알약 등장 순서의 시작 (제목 다음)
const FIRST_STAGGER_ORDER = 6;

interface HomeInspirationsProps {
  title: string;
  uiLanguage: UiLanguage;
}

/** 추천 구역: 저장된 인기 쇼츠 결과로 이동하는 알약들 (불러오는 중·비어 있음·실패면 제목까지 그리지 않음) */
export function HomeInspirations({ title, uiLanguage }: HomeInspirationsProps) {
  const { result: inspirations } = useCachedRequest(`inspirations:${uiLanguage}`, () =>
    fetchInspirations(uiLanguage),
  );
  if (!inspirations || inspirations.length === 0) {
    return null;
  }
  return (
    <>
      <p className="animate-rise text-base leading-none sm:text-lg">{title}</p>
      <ul className="flex max-w-full flex-wrap justify-center gap-3">
        {inspirations.map((inspiration, inspirationIndex) => (
          <li
            key={inspiration.shareId}
            className="seoulit-stagger max-w-full animate-rise"
            style={{ ["--seoulit-stagger-order" as string]: FIRST_STAGGER_ORDER + inspirationIndex }}
          >
            <Link
              href={toSharedResultPath(inspiration.shareId)}
              className="flex h-10 max-w-full cursor-pointer items-center rounded-full border border-on-photo bg-on-photo-glass px-5.75 text-base leading-none backdrop-blur-[1.875rem] sm:text-lg transition-all duration-(--seoulit-duration-base) ease-spring hover:-translate-y-1 hover:scale-105 hover:bg-field-on-photo hover:text-field-on-photo-text hover:shadow-float active:scale-95"
            >
              <span className="truncate">{toInspirationLabel(inspiration)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
