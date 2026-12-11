/**
 * 하트(장소 저장) API: 누름·해제 전송, 관리자 집계·전체 기록
 */
import { isMockApiEnabled, requestJson, sendRequest } from "./seoulitApiClient";
import type { UiLanguage } from "./seoulitApiTypes";

export type SavedPlaceCategory = "ATTRACTION" | "RESTAURANT" | "EVENT";

export interface SavedPlaceBody {
  clientToken: string;
  placeName: string;
  category: SavedPlaceCategory;
  shareId: string | null;
  uiLanguage: UiLanguage | null;
  isSaved: boolean;
}

/** 내 하트 1건의 출처 (공유 ID 를 아는 것만 옴) */
export interface SavedPlaceOrigin {
  placeName: string;
  shareId: string;
}

export interface SavedPlaceStatistics {
  totalCount: number;
  visitorCount: number;
  placeCount: number;
  categoryCounts: Array<{ category: SavedPlaceCategory; count: number }>;
  dailyCounts: Array<{ date: string; count: number }>;
  topPlaces: Array<{
    placeName: string;
    category: SavedPlaceCategory;
    count: number;
    lastSavedAt: string;
    videos: Array<{ shareId: string; title: string | null; url: string | null; count: number }>;
  }>;
}

export interface SavedPlaceRecords {
  totalCount: number;
  page: number;
  pageSize: number;
  records: Array<{
    placeName: string;
    category: SavedPlaceCategory;
    savedAt: string;
    uiLanguage: UiLanguage | null;
    shareId: string | null;
    videoTitle: string | null;
    videoUrl: string | null;
  }>;
}

// null: 전체
export interface SavedPlaceFilter {
  days: number | null;
  category: SavedPlaceCategory | null;
}

/** 하트 누름·해제 전송 (응답 본문 없음) */
export async function sendSavedPlace(body: SavedPlaceBody): Promise<void> {
  if (isMockApiEnabled) {
    return;
  }
  await sendRequest({ method: "POST", path: "/api/saved-places", requestBody: body });
}

/** 내 하트의 출처 조회: 토큰은 본문으로만 보냄 (예전 항목 채우기용) */
export function fetchSavedPlaceOrigins(clientToken: string): Promise<SavedPlaceOrigin[]> {
  return requestJson({ method: "POST", path: "/api/saved-places/origins", requestBody: { clientToken } });
}

function toQuery({ days, category }: SavedPlaceFilter, page?: number): string {
  const query = new URLSearchParams();
  if (days !== null) {
    query.set("days", String(days));
  }
  if (category !== null) {
    query.set("category", category);
  }
  if (page !== undefined) {
    query.set("page", String(page));
  }
  const text = query.toString();
  return text === "" ? "" : `?${text}`;
}

export function fetchSavedPlaceStatistics(filter: SavedPlaceFilter): Promise<SavedPlaceStatistics> {
  return requestJson({ method: "GET", path: `/api/admin/saved-places/statistics${toQuery(filter)}` });
}

/** 전체 기록: 최근 순, page 는 0부터 */
export function fetchSavedPlaceRecords(filter: SavedPlaceFilter, page: number): Promise<SavedPlaceRecords> {
  return requestJson({ method: "GET", path: `/api/admin/saved-places${toQuery(filter, page)}` });
}
