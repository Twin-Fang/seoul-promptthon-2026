"use client";

import { useEffect, useRef, useState } from "react";
import { fetchRelatedContent } from "@/api/seoulitOperatorApiClient";
import {
  applyRelatedContentAnswer,
  applyRelatedContentFailure,
  pickNextRelatedContentRequest,
  type RelatedContentEntries,
  type RelatedContentEntry,
} from "./relatedContentQueue";

// 이름 목록을 효과의 의존 값 하나로 (이름에 줄바꿈은 없음)
const NAME_SEPARATOR = "\n";

/**
 * 관련 비짓서울 콘텐츠: 주어진 이름(지금 보이는 쪽의 새로 만들 콘텐츠)을 한 번에 하나씩 차례로 물음
 * 이름 목록이 바뀌거나 화면이 사라지면 차례를 멈춤 (이미 묻고 있던 답은 받아 둠)
 * 답은 이 화면의 메모리에만 둠 (브라우저 저장소에 넣지 않음), 상세 패널도 같은 답을 씀
 */
export function useRelatedContent(
  names: readonly string[],
): RelatedContentEntries {
  const [entries, setEntries] = useState<RelatedContentEntries>({});
  // 차례를 고를 때 쓰는 최신 값 (그리기와 따로)
  const entriesRef = useRef<RelatedContentEntries>({});
  // 묻고 있는 요청: 이름 목록이 바뀌어도 끝날 때까지 다음 요청을 보내지 않음
  const requestInFlightRef = useRef<Promise<void>>(Promise.resolve());
  const namesKey = names.join(NAME_SEPARATOR);

  useEffect(() => {
    const queueNames = namesKey === "" ? [] : namesKey.split(NAME_SEPARATOR);
    let isStopped = false;
    let waitTimerId: number | undefined;

    const saveEntry = (name: string, entry: RelatedContentEntry) => {
      entriesRef.current = { ...entriesRef.current, [name]: entry };
      setEntries(entriesRef.current);
    };

    const askNext = () => {
      if (isStopped) {
        return;
      }
      const nextRequest = pickNextRelatedContentRequest(
        queueNames,
        entriesRef.current,
        Date.now(),
      );
      if (nextRequest === null) {
        return;
      }
      waitTimerId = window.setTimeout(() => {
        const { name } = nextRequest;
        requestInFlightRef.current = fetchRelatedContent(name)
          .then((answer) =>
            saveEntry(
              name,
              applyRelatedContentAnswer(entriesRef.current[name], answer, Date.now()),
            ),
          )
          .catch(() => saveEntry(name, applyRelatedContentFailure()))
          .finally(askNext);
      }, nextRequest.waitMilliseconds);
    };

    // 앞 목록에서 묻던 요청이 끝난 뒤에 시작 (동시에 둘을 묻지 않음)
    requestInFlightRef.current.then(askNext);
    return () => {
      isStopped = true;
      window.clearTimeout(waitTimerId);
    };
  }, [namesKey]);

  return entries;
}
