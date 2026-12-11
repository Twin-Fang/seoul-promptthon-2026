"use client";

import { useEffect, useState } from "react";
import { fetchNearbyDetail, fetchSharedAnalysis } from "@/api/seoulitApiClient";
import type { AnalysisResponse, NearbyDetail, UiLanguage } from "@/api/seoulitApiTypes";
import { toLikedPlacePhotoUrls, toLikedPlaceSource, type LikedPlaceSource } from "./likedPlaceSource";
import { toSecureImageUrl, type SavedPlaceDetail } from "./savedPlaceDetails";

// 같은 shareId·장소는 화면이 열려 있는 동안 1번만 조회 (실패는 null 로 기억해 다시 부르지 않음)
const analysisBySharedId = new Map<string, Promise<AnalysisResponse | null>>();
const nearbyDetailByRequestKey = new Map<string, Promise<NearbyDetail | null>>();

function loadSharedAnalysis(shareId: string): Promise<AnalysisResponse | null> {
  let analysis = analysisBySharedId.get(shareId);
  if (analysis === undefined) {
    analysis = fetchSharedAnalysis(shareId).catch(() => null);
    analysisBySharedId.set(shareId, analysis);
  }
  return analysis;
}

function loadNearbyDetail(placeId: string, uiLanguage: UiLanguage): Promise<NearbyDetail | null> {
  const requestKey = `${placeId}|${uiLanguage}`;
  let nearbyDetail = nearbyDetailByRequestKey.get(requestKey);
  if (nearbyDetail === undefined) {
    nearbyDetail = fetchNearbyDetail(placeId, uiLanguage).catch(() => null);
    nearbyDetailByRequestKey.set(requestKey, nearbyDetail);
  }
  return nearbyDetail;
}

interface LikedPlaceLookup {
  // 어떤 요청의 결과인지 (요청이 바뀌면 이전 결과는 버림)
  requestKey: string;
  analysis: AnalysisResponse | null;
  nearbyDetail: NearbyDetail | null;
}

export interface LikedPlaceInfo {
  // 영상에서 나온 장소의 상세 값 (조회 전·실패·결과에서 사라짐이면 null)
  source: LikedPlaceSource | null;
  nearbyDetail: NearbyDetail | null;
  // 카드·상세 창 사진 후보 (앞에서부터 시도)
  photoUrls: string[];
  isLoading: boolean;
}

/**
 * 좋아요 장소 1건의 조회: 영상 장소는 분석 결과(shareId), 주변 장소는 상세 조회(placeId)
 * 조회가 실패하거나 결과가 지워져도 저장된 값만으로 동작
 */
export function useLikedPlaceInfo(detail: SavedPlaceDetail | undefined, placeName: string, uiLanguage: UiLanguage): LikedPlaceInfo {
  const isNearby = detail?.placeOriginKind === "NEARBY";
  const shareId = isNearby ? null : (detail?.shareId ?? null);
  const placeId = isNearby ? (detail?.placeId ?? null) : null;
  const requestKey = shareId ? `share:${shareId}` : placeId ? `place:${placeId}|${uiLanguage}` : "";
  const [lookup, setLookup] = useState<LikedPlaceLookup | null>(null);

  useEffect(() => {
    if (requestKey === "") {
      return;
    }
    let isCancelled = false;
    const request = shareId
      ? loadSharedAnalysis(shareId).then((analysis) => ({ requestKey, analysis, nearbyDetail: null }))
      : loadNearbyDetail(placeId ?? "", uiLanguage).then((nearbyDetail) => ({ requestKey, analysis: null, nearbyDetail }));
    void request.then((result) => {
      if (!isCancelled) {
        setLookup(result);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [requestKey, shareId, placeId, uiLanguage]);

  const currentLookup = lookup?.requestKey === requestKey ? lookup : null;
  const source = currentLookup?.analysis ? toLikedPlaceSource(currentLookup.analysis, detail, placeName) : null;
  const nearbyDetail = currentLookup?.nearbyDetail ?? null;
  return {
    source,
    nearbyDetail,
    photoUrls: toLikedPlacePhotoUrls(detail, source, toSecureImageUrl(nearbyDetail?.place?.imageUrl)),
    isLoading: requestKey !== "" && currentLookup === null,
  };
}
