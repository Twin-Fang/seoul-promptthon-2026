import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { fetchNearbyDetailOnServer } from "@/api/seoulitServerApiClient";
import { PlaceDetailPage } from "@/features/place/PlaceDetailPage";

// 탭 제목·미리보기는 요청 언어를 모르므로 영어 (화면이 뜬 뒤 선택 언어의 이름으로 바뀜)
const METADATA_LANGUAGE = "en";

// 주소 조각 > 장소 ID (잘못된 퍼센트 인코딩은 원문 그대로 두어 서버 검증이 거절)
function toPlaceId(routeValue: string): string {
  try {
    return decodeURIComponent(routeValue);
  } catch {
    return routeValue;
  }
}

/** 탭 제목: 장소 이름 (장소를 못 읽으면 기본 제목) */
export async function generateMetadata({ params }: PageProps<"/place/[placeId]">): Promise<Metadata> {
  const { placeId } = await params;
  const place = (await fetchNearbyDetailOnServer(toPlaceId(placeId), METADATA_LANGUAGE))?.place ?? null;
  if (place === null) {
    return { title: "SEOULIT" };
  }
  const title = `${place.title} | SEOULIT`;
  const description = [place.categoryName, place.address].filter(Boolean).join(" · ") || undefined;
  return {
    title,
    description,
    openGraph: { title, description, type: "article", siteName: "SEOULIT", images: place.imageUrl === null ? undefined : [place.imageUrl] },
    twitter: { card: place.imageUrl === null ? "summary" : "summary_large_image", title, description },
  };
}

/** 주소의 placeId 를 읽어 장소 화면에 전달 (요청 시점에 그림: 제목도 요청마다 서버에서 조회) */
async function PlaceLoader({ params }: { params: PageProps<"/place/[placeId]">["params"] }) {
  await connection();
  const { placeId } = await params;
  return <PlaceDetailPage placeId={toPlaceId(placeId)} />;
}

/** 주변 장소 상세 (/place/{placeId}) */
export default function Page({ params }: PageProps<"/place/[placeId]">) {
  return (
    <Suspense>
      <PlaceLoader params={params} />
    </Suspense>
  );
}
