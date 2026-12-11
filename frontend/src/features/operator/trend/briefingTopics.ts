/**
 * AI 브리핑 소제목 4개의 표시 정보: topic > 소제목, 아이콘, 눌렀을 때 이동할 화면
 * 순수 함수 파일 (타입 외에 불러오지 않음)
 */
import type { BriefingSection, BriefingTopic } from "@/api/seoulitOperatorApiTypes";
import type { IconName } from "@/design/components/Icon";
import type { OperatorView } from "../operatorNavigation";

export interface BriefingTopicDisplay {
  title: string;
  iconName: IconName;
  targetView: OperatorView;
}

const topicDisplayByTopic: Record<BriefingTopic, BriefingTopicDisplay> = {
  POPULAR_PLACE: { title: "많이 나온 장소", iconName: "mapPin", targetView: "analysis" },
  TRENDING_AREA: { title: "뜨는 지역", iconName: "trendingUp", targetView: "areas" },
  VIDEO_LANGUAGE: { title: "영상 언어", iconName: "globe", targetView: "analysis" },
  VISIT_SEOUL_GAP: { title: "비짓서울 보완할 점", iconName: "landmark", targetView: "todo" },
};

/** 화면에 그릴 섹션: 모르는 topic·문장 없는 섹션은 뺌 (예전 응답은 sections 가 없어 빈 목록) */
export function toDisplayableSections(
  sections: readonly BriefingSection[] | undefined,
): Array<BriefingSection & { display: BriefingTopicDisplay }> {
  return (sections ?? [])
    .filter((section) => section.topic in topicDisplayByTopic && section.sentences.length > 0)
    .map((section) => ({ ...section, display: topicDisplayByTopic[section.topic] }));
}
