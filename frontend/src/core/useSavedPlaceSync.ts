"use client";

import { useContext, useEffect } from "react";
import { sendSavedPlace, type SavedPlaceCategory } from "@/api/seoulitSavedPlaceApiClient";
import { SavedPlaceOriginContext } from "./savedPlaceOrigin";
import { SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY, SYNCED_SAVED_PLACES_STORAGE_KEY } from "./storageKeys";
import { useStoredNameList, writeStoredNameList, readStoredNameList } from "./storedNameList";

// 전송 중인 장소 이름 (같은 장소 카드가 여러 개여도 1번만 보냄)
const sendingNames = new Set<string>();

// 익명 구분용 무작위 값: 처음 보낼 때 만들어 이 브라우저에 보관 (저장소를 못 쓰면 예외 > 전송 안 함)
function readClientToken(): string {
  const storedToken = window.localStorage.getItem(SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY);
  if (storedToken !== null) {
    return storedToken;
  }
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  window.localStorage.setItem(SAVED_PLACE_CLIENT_TOKEN_STORAGE_KEY, token);
  return token;
}

/**
 * 화면의 하트와 서버 맞추기: 다르면 전송 > 성공하면 보낸 목록에 반영
 * 실패하면 그대로 두고, 다음에 이 카드가 보일 때 다시 전송
 */
export function useSavedPlaceSync(placeName: string, category: SavedPlaceCategory, isSaved: boolean) {
  const { shareId, uiLanguage } = useContext(SavedPlaceOriginContext);
  const isSynced = useStoredNameList(SYNCED_SAVED_PLACES_STORAGE_KEY).includes(placeName);

  useEffect(() => {
    if (isSaved === isSynced || sendingNames.has(placeName)) {
      return;
    }
    sendingNames.add(placeName);
    const send = async () => {
      try {
        await sendSavedPlace({
          clientToken: readClientToken(),
          placeName,
          category,
          shareId,
          uiLanguage,
          isSaved,
        });
        sendingNames.delete(placeName);
        const otherNames = readStoredNameList(SYNCED_SAVED_PLACES_STORAGE_KEY).filter((name) => name !== placeName);
        // 목록이 바뀌면 다시 비교 (전송 중에 하트를 또 눌렀으면 이어서 전송)
        writeStoredNameList(SYNCED_SAVED_PLACES_STORAGE_KEY, isSaved ? [...otherNames, placeName] : otherNames);
      } catch {
        sendingNames.delete(placeName);
      }
    };
    void send();
  }, [placeName, category, isSaved, isSynced, shareId, uiLanguage]);
}
