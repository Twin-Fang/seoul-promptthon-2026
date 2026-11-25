import type { PlaceMapLinks } from "@/api/seoulitApiTypes";
import { Icon } from "@/design/components/Icon";
import { LinkButton } from "@/design/components/LinkButton";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface PlaceMapLinkPillsProps {
  mapLinks: PlaceMapLinks;
  messages: TravelerMessages;
}

// 지도 앱 3곳: 응답 필드 > 이름 (고유 이름이라 번역하지 않음)
const mapApplications: Array<{ linkKey: keyof PlaceMapLinks; name: string }> = [
  { linkKey: "googleMaps", name: "Google Maps" },
  { linkKey: "naverMap", name: "Naver Map" },
  { linkKey: "kakaoMap", name: "Kakao Map" },
];

/** 지도에서 열기 버튼: 서버가 준 지도 주소만 (새 탭) */
export function PlaceMapLinkPills({ mapLinks, messages }: PlaceMapLinkPillsProps) {
  const availableApplications = mapApplications.filter(
    (mapApplication) => mapLinks[mapApplication.linkKey],
  );
  if (availableApplications.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1 text-sm font-semibold text-text">
        <Icon name="mapPin" />
        {messages.openInMapsLabel}
      </span>
      {availableApplications.map((mapApplication) => (
        <LinkButton
          key={mapApplication.linkKey}
          href={mapLinks[mapApplication.linkKey] ?? ""}
          isExternal
          variant="outline"
          size="small"
        >
          {mapApplication.name}
        </LinkButton>
      ))}
    </div>
  );
}
