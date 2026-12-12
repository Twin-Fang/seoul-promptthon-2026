import { AiSparkle, type AiSparkleSize, type AiSparkleState } from "./AiSparkle";
import { joinClassNames } from "../joinClassNames";

export type AiMarkSize = "sm" | "md";

interface AiMarkProps {
  // AI 가 만든 결과의 종류 (예: "AI 요약", "AI 추천")
  label: string;
  // 별이 움직임 (idle 대기, generating 생성 중)
  sparkleState: AiSparkleState;
  // md: 카드 머리(제목), sm: 작은 자리 (줄 머리, 목록)
  size?: AiMarkSize;
  className?: string;
}

const sparkleSizeByMarkSize: Record<AiMarkSize, AiSparkleSize> = { sm: "sm", md: "md" };
const labelClassNameByMarkSize: Record<AiMarkSize, string> = {
  sm: "text-sm font-bold",
  md: "text-xl font-bold tracking-tighter",
};

/** 관리자 화면 AI 표식 (AI 브리핑·추천·요약·추정 장소 공통, 관광객 화면은 AiBadge): Figma sparkle 별 + 그라데이션 글자 (AI 결과는 모두 이 표식으로 통일) */
export function AiMark({ label, sparkleState, size = "sm", className }: AiMarkProps) {
  return (
    <span className={joinClassNames("inline-flex items-center gap-1.5 whitespace-nowrap text-brand", className)}>
      <AiSparkle size={sparkleSizeByMarkSize[size]} state={sparkleState} />
      <span className={joinClassNames("seoulit-ai-gradient-text leading-none", labelClassNameByMarkSize[size])}>{label}</span>
    </span>
  );
}
