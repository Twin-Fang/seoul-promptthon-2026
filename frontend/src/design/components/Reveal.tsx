"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { joinClassNames } from "@/design/joinClassNames";

interface RevealProps {
  children: ReactNode;
  // 같이 보이는 항목의 순서 (0부터, 차례로 떠오름)
  order?: number;
  className?: string;
}

/** 화면에 들어오면 한 번 떠오르는 감싸개 (움직임 줄이기 설정은 CSS 가 처리) */
export function Reveal({ children, order = 0, className }: RevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (element === null) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.dataset.visible = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={joinClassNames("seoulit-reveal", className)}
      style={{ "--seoulit-stagger-order": order } as CSSProperties}
    >
      {children}
    </div>
  );
}
