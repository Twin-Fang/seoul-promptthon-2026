import type { TodoResolutionType } from "@/api/seoulitOperatorApiTypes";

// 처리 종류 (선택지 순서)
export const todoResolutionTypes: readonly TodoResolutionType[] = ["done", "falsePositive", "exception"];

export const todoResolutionLabelByType: Record<TodoResolutionType, string> = {
  done: "완료",
  falsePositive: "오탐",
  exception: "예외",
};

// 오탐·예외는 뜻이 바로 안 읽혀 한 줄로 덧붙임
export const todoResolutionHintByType: Record<TodoResolutionType, string> = {
  done: "할 일을 마쳤습니다.",
  falsePositive: "잘못 잡힌 항목입니다.",
  exception: "하지 않기로 한 항목입니다.",
};

// 사유 최대 글자 수 (서버 검사와 같은 값)
export const MAXIMUM_TODO_RESOLUTION_REASON_LENGTH = 300;
