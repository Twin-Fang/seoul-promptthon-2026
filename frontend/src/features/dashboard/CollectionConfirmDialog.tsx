import type { CollectionSource } from "@/api/seoulitApiTypes";
import { ConfirmDialog } from "@/design/components/ConfirmDialog";

// 실행 전 확인 문구 (영상마다 Claude 호출 비용이 드는 실행)
const confirmTextBySource: Record<
  CollectionSource,
  { title: string; description: string }
> = {
  SAMPLE: {
    title: "샘플 수집을 실행할까요?",
    description:
      "예시 캡션을 실제 엔진으로 처리합니다. 영상마다 Claude를 호출해 비용이 들고, 끝날 때까지 몇 분 걸릴 수 있습니다.",
  },
  YOUTUBE: {
    title: "YouTube 수집을 실행할까요?",
    description:
      "YouTube에서 이번 주 영상을 찾아 실제 엔진으로 처리합니다. YouTube 하루 사용 한도와 Claude 호출 비용을 쓰고, 끝날 때까지 몇 분 걸릴 수 있습니다.",
  },
};

interface CollectionConfirmDialogProps {
  // 확인을 기다리는 수집 종류 (없으면 닫힘)
  sourceToConfirm: CollectionSource | null;
  onConfirmed: () => void;
  onCancelled: () => void;
}

/** 수집 실행 확인 대화상자: 샘플·YouTube 수집 공용 (평가·색인 실행과 같은 방식) */
export function CollectionConfirmDialog({
  sourceToConfirm,
  onConfirmed,
  onCancelled,
}: CollectionConfirmDialogProps) {
  const confirmText = confirmTextBySource[sourceToConfirm ?? "SAMPLE"];
  return (
    <ConfirmDialog
      isOpen={sourceToConfirm !== null}
      title={confirmText.title}
      description={confirmText.description}
      confirmLabel="실행"
      cancelLabel="취소"
      onConfirmed={onConfirmed}
      onCancelled={onCancelled}
    />
  );
}
