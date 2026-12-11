import { Icon, type IconName } from "@/design/components/Icon";

/** 정보 줄의 이름 칸: 옅은 아이콘(24 칸) + 이름 (Figma 275:6327, 결과 화면과 장소 페이지 공용) */
export function FactTerm({ iconName, label }: { iconName: IconName; label: string }) {
  return (
    <dt className="flex items-start gap-1.5 tracking-heading text-text-subtitle">
      {/* 높이는 글자 한 줄에 맞춤 (아이콘이 줄 간격을 넓히지 않음) */}
      <span className="flex h-[1lh] w-6 shrink-0 items-center justify-center text-icon-faint">
        <Icon name={iconName} strokeWidth={1.5} className="size-5" />
      </span>
      {label}
    </dt>
  );
}
