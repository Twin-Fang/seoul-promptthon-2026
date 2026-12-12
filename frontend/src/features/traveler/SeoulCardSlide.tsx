import { useEffect, useRef } from "react";
import type { SeoulCard } from "@/api/seoulitSeoulCardApiTypes";
import { joinClassNames } from "@/design/joinClassNames";

interface SeoulCardSlideProps {
  card: SeoulCard;
  metaParts: string[];
  // 사진이 없거나 실패했을 때의 바탕색
  fallbackClassName: string;
  isVisible: boolean;
  hasImageFailed: boolean;
  // 사진을 그릴 준비가 끝났거나 받기에 실패했을 때 한 번 (부모에서 고정된 함수여야 함)
  onImageSettled: (imageUrl: string, hasFailed: boolean) => void;
}

/** 서울 소식 카드 한 장: 보이지 않을 때도 겹쳐 두어 사진을 미리 받음 > 차례가 되면 앞 장 위로 서서히 나타남 */
export function SeoulCardSlide({
  card,
  metaParts,
  fallbackClassName,
  isVisible,
  hasImageFailed,
  onImageSettled,
}: SeoulCardSlideProps) {
  const { imageUrl } = card;
  const hasImage = imageUrl !== null && !hasImageFailed;
  const imageRef = useRef<HTMLImageElement>(null);

  // 내려받기와 디코딩 완료 확인 (화면이 붙기 전에 이미 받은 사진도 놓치지 않음)
  useEffect(() => {
    const imageElement = imageRef.current;
    if (imageElement === null || imageUrl === null) {
      return;
    }
    let isCurrent = true;
    const settle = () => {
      if (isCurrent) {
        onImageSettled(imageUrl, imageElement.naturalWidth === 0);
      }
    };
    imageElement.decode().then(settle, settle);
    return () => {
      isCurrent = false;
    };
  }, [imageUrl, onImageSettled]);

  return (
    <div
      aria-hidden={!isVisible}
      inert={!isVisible}
      className={joinClassNames(
        "absolute inset-0 transition-opacity",
        // 앞 장은 새 장이 다 덮은 뒤(1초) 사라져 전환 중 바탕이 비치지 않음
        isVisible ? "z-10 opacity-100 duration-1000 ease-out" : "opacity-0 delay-1000 duration-0",
        !hasImage && fallbackClassName,
      )}
    >
      {hasImage && (
        // eslint-disable-next-line @next/next/no-img-element -- 외부 공공데이터 사진은 원본 주소 그대로 표시
        <img
          ref={imageRef}
          src={imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {/* 위는 맑게, 아래로 갈수록 검정 80% (글자 받침) */}
      <span aria-hidden className="absolute inset-0 bg-linear-to-t from-photo-shade to-transparent" />
      {/* 앞 장 글자가 먼저 빠진 뒤 새 글자가 올라와 두 글자가 겹치지 않음 */}
      <div
        className={joinClassNames(
          "relative flex h-full flex-col justify-end gap-5 p-6 transition-[opacity,translate] ease-out sm:p-10 lg:p-20",
          isVisible ? "translate-y-0 opacity-100 delay-400 duration-700" : "translate-y-3 opacity-0 duration-300",
        )}
      >
        <h3 className="text-title font-semibold tracking-heading break-keep lg:text-heading">{card.name}</h3>
        {card.summary !== null && (
          <p className="mt-5 line-clamp-2 max-w-prose text-lg font-medium break-keep lg:text-subhead lg:leading-normal">
            {card.summary}
          </p>
        )}
        {metaParts.length > 0 && (
          <p className="flex items-center gap-2 text-lg font-medium">
            {metaParts.map((metaPart, metaIndex) => (
              <span key={metaPart} className="flex items-center gap-2">
                {metaIndex > 0 && <span aria-hidden className="h-4.5 w-px bg-on-photo" />}
                {metaPart}
              </span>
            ))}
          </p>
        )}
      </div>
      {/* 웹사이트 주소가 있는 카드만: 카드 전체를 눌러 새 탭으로 열기 */}
      {card.websiteUrl !== null && (
        <a
          href={card.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={card.name}
          className="absolute inset-0 cursor-pointer"
        />
      )}
    </div>
  );
}
