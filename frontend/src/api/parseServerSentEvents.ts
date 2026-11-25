/**
 * text/event-stream 글자 조각 > 이벤트 목록 (조각이 이벤트 중간에서 끊겨도 이어 붙임)
 */

export interface ServerSentEvent {
  // event: 줄 값, 없으면 "message"
  eventName: string;
  // data: 줄들을 줄바꿈으로 이은 값
  data: string;
}

export interface ServerSentEventParser {
  // 받은 글자 조각을 넣으면 그 사이 완성된 이벤트를 돌려줌
  pushChunk: (textChunk: string) => ServerSentEvent[];
}

const DEFAULT_EVENT_NAME = "message";

/** 이벤트 블록 1개(빈 줄 사이 글자) > 이벤트, data 가 없으면 null (주석·heartbeat) */
function toServerSentEvent(eventBlock: string): ServerSentEvent | null {
  let eventName = DEFAULT_EVENT_NAME;
  const dataLines: string[] = [];
  for (const line of eventBlock.split("\n")) {
    if (line.startsWith("event:")) {
      eventName = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      // 규격: 콜론 뒤 공백 1칸만 제거
      const dataText = line.slice("data:".length);
      dataLines.push(dataText.startsWith(" ") ? dataText.slice(1) : dataText);
    }
  }
  return dataLines.length === 0
    ? null
    : { eventName, data: dataLines.join("\n") };
}

/** 이어 받기용 파서 만들기 (끝나지 않은 블록은 다음 조각까지 보관) */
export function createServerSentEventParser(): ServerSentEventParser {
  let pendingText = "";
  return {
    pushChunk(textChunk) {
      pendingText += textChunk.replace(/\r\n?/g, "\n");
      const eventBlocks = pendingText.split("\n\n");
      pendingText = eventBlocks.pop() ?? "";
      return eventBlocks
        .map(toServerSentEvent)
        .filter((event): event is ServerSentEvent => event !== null);
    },
  };
}
