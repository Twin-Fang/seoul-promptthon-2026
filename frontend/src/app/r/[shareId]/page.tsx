import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchSharedAnalysisOnServer } from "@/api/seoulitServerApiClient";
import { SharedResultPage } from "@/features/traveler/SharedResultPage";
import { getTravelerMessages } from "@/i18n/getTravelerMessages";

// 미리보기 설명에 넣을 장소 이름 최대 수
const MAXIMUM_DESCRIPTION_PLACE_COUNT = 6;

/** 공유 미리보기: 제목에 장소 이름 (결과를 못 읽으면 기본 제목) */
export async function generateMetadata({
  params,
}: PageProps<"/r/[shareId]">): Promise<Metadata> {
  const { shareId } = await params;
  const messages = getTravelerMessages("en");
  const analysis = await fetchSharedAnalysisOnServer(shareId);
  const placeNames = (analysis?.places ?? []).map((place) => place.displayName);
  const title = `${messages.formatShareTitle(placeNames)} | SEOULIT`;
  const description =
    analysis?.insight?.summary ??
    (placeNames.length > 0
      ? placeNames.slice(0, MAXIMUM_DESCRIPTION_PLACE_COUNT).join(" · ")
      : messages.landing.heroLead);
  const thumbnailUrl = analysis?.video.thumbnailUrl ?? null;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      siteName: "SEOULIT",
      images: thumbnailUrl === null ? undefined : [thumbnailUrl],
    },
    twitter: { card: thumbnailUrl === null ? "summary" : "summary_large_image", title, description },
  };
}

/** 주소의 shareId 를 읽어 공유 결과 화면에 전달 (요청 시점에 그림: 제목도 요청마다 서버에서 조회, 없는 결과는 proxy.ts 가 먼저 404 로 돌림) */
async function SharedResultLoader({
  params,
}: {
  params: PageProps<"/r/[shareId]">["params"];
}) {
  await connection();
  const { shareId } = await params;
  return <SharedResultPage shareId={shareId} />;
}

/** 공유 결과 (/r/{shareId}) */
export default function Page({ params }: PageProps<"/r/[shareId]">) {
  return (
    <Suspense>
      <SharedResultLoader params={params} />
    </Suspense>
  );
}
