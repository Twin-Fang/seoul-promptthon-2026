import { Badge, type BadgeTone } from "@/design/components/Badge";
import type { IconName } from "@/design/components/Icon";
import { todoStatusLabel, type TodoStatus } from "./todo/todoStatus";

// 비짓서울 상태 > 색·아이콘 (할 일 표, 콘텐츠 분석 표, 지역 분석 장소 목록이 같은 뜻이면 같은 모양)
const appearanceByStatus: Record<TodoStatus, { tone: BadgeTone; iconName?: IconName }> = {
  none: { tone: "alertSolid", iconName: "close" },
  candidate: { tone: "orange", iconName: "question" },
  registered: { tone: "verified", iconName: "checkCircle" },
  needsVerification: { tone: "orange", iconName: "search" },
  translate: { tone: "purple", iconName: "globe" },
  outdated: { tone: "muted", iconName: "calendar" },
  checking: { tone: "outline" },
};

interface VisitSeoulStatusBadgeProps {
  status: TodoStatus;
  // 기본 이름 대신 보일 글자 (같은 뜻의 다른 화면 문구)
  label?: string;
  title?: string;
}

/** 비짓서울 상태 배지: 없음 X 강조, 후보 주황, 등록 초록, 번역 보라, 오래됨 회색, 확인 중 점선 */
export function VisitSeoulStatusBadge({ status, label, title }: VisitSeoulStatusBadgeProps) {
  const { tone, iconName } = appearanceByStatus[status];
  return (
    <Badge tone={tone} iconName={iconName} title={title}>
      {label ?? todoStatusLabel[status]}
    </Badge>
  );
}
