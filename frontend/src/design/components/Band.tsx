import type { ReactNode } from "react";
import { joinClassNames } from "../joinClassNames";

// accent 주홍 띠, ink 잉크 띠
export type BandTone = "accent" | "ink";
// line 한 문장 띠(결과 요약), statement 큰 명조 문장 + 설명 + 행동
type BandSize = "line" | "statement";

interface BandProps {
  tone?: BandTone;
  size?: BandSize;
  // 띠에 적는 한 문장
  title: ReactNode;
  description?: string;
  // 오른쪽 행동 자리
  action?: ReactNode;
  // 안쪽 폭 클래스 (화면 폭에 맞춤)
  containerClassName?: string;
}

const classNameByTone: Record<BandTone, string> = {
  accent: "bg-accent text-on-accent border-on-accent",
  ink: "bg-inverse text-on-inverse border-on-inverse",
};

/** 색 띠: 화면 폭 전체 구역 경계 (한 문장, 아래 절취선) */
export function Band({
  tone = "accent",
  size = "statement",
  title,
  description,
  action,
  containerClassName = "max-w-landing",
}: BandProps) {
  return (
    <section
      className={joinClassNames(
        "border-b border-dashed",
        classNameByTone[tone],
      )}
    >
      <div
        className={joinClassNames(
          "mx-auto flex w-full flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 sm:px-6",
          size === "line" ? "py-3.5" : "py-14 sm:py-16",
          containerClassName,
        )}
      >
        <div className={joinClassNames("min-w-0", size === "statement" && "max-w-prose")}>
          {size === "line" ? (
            <p className="text-sm font-semibold sm:text-base">{title}</p>
          ) : (
            <h2 className="font-display text-title tracking-tight text-balance sm:text-heading">
              {title}
            </h2>
          )}
          {description && <p className="mt-4 text-base sm:text-lg">{description}</p>}
        </div>
        {action}
      </div>
    </section>
  );
}
