import type { ReactNode } from "react";

// 늘린 링크: 이름 글자의 ::after 가 카드 전체(사진 포함)를 덮음 > 하트·버튼은 z-10 으로 위에 둠
// 초점 표시는 카드 바깥 테두리 (카드 li 가 CARD_LINK_FOCUS_CLASS_NAME 를 가짐)
const STRETCHED_LINK_CLASS_NAME = "cursor-pointer outline-none after:absolute after:inset-0 after:content-['']";

// 카드 안에 늘린 링크가 초점을 받으면 카드 안쪽에 테두리 (가로 스크롤 줄에서 바깥 테두리가 잘리지 않게)
export const CARD_LINK_FOCUS_CLASS_NAME =
  "relative has-[[data-card-link]:focus-visible]:outline-2 has-[[data-card-link]:focus-visible]:-outline-offset-2 has-[[data-card-link]:focus-visible]:outline-text";

// 이름 위에 올릴 행동 줄 (늘린 링크보다 위)
export const CARD_ACTIONS_LAYER_CLASS_NAME = "relative z-10";

interface CardTitleLinkProps {
  // 새 탭으로 열 주소 (없으면 링크가 아닌 글자)
  href: string | null;
  className?: string;
  children: ReactNode;
}

/** 카드 이름: 주소가 있으면 카드 전체를 새 탭 링크로 늘림 (안에 버튼을 넣지 않음), 없으면 글자 */
export function CardTitleLink({ href, className, children }: CardTitleLinkProps) {
  if (href === null) {
    return <p className={className}>{children}</p>;
  }
  return (
    <p className={className}>
      <a href={href} target="_blank" rel="noopener noreferrer" data-card-link className={STRETCHED_LINK_CLASS_NAME}>
        {children}
      </a>
    </p>
  );
}
