import { PlaceStamp } from "@/design/components/PlaceStamp";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { heroExampleStamps } from "./heroExampleStamps";

interface HeroStampClusterProps {
  messages: TravelerMessages;
}

// 겹쳐 놓는 자리 3개 (넓은 화면: 지그재그, 좁은 화면: 가운데로 모아 겹침)
const positionClassNames = [
  "lg:absolute lg:top-6 lg:left-0",
  "-ml-7 lg:absolute lg:top-40 lg:left-44 lg:ml-0",
  "-mt-9 lg:absolute lg:top-0 lg:right-0 lg:mt-0",
];

/** 첫 화면 도장 묶음: 예시 장소 3개가 차례로 찍힘 (공식 확인 2, 데이터에 없음 1) */
export function HeroStampCluster({ messages }: HeroStampClusterProps) {
  return (
    <ul
      aria-label={messages.landing.heroStampsLabel}
      className="relative flex flex-wrap justify-center lg:block lg:h-96"
    >
      {heroExampleStamps.map((exampleStamp, stampIndex) => (
        <li key={exampleStamp.placeName} className={positionClassNames[stampIndex]}>
          <span className="lg:hidden">
            <PlaceStamp
              tone={exampleStamp.tone}
              size="medium"
              topLabel={exampleStamp.districtNameByLanguage[messages.uiLanguage]}
              name={exampleStamp.placeName}
              statusText={
                exampleStamp.tone === "verified"
                  ? messages.stampVerifiedText
                  : messages.stampMissingText
              }
              rotationDegrees={exampleStamp.rotationDegrees}
              isPressed
              pressOrder={stampIndex * 3}
            />
          </span>
          <span className="hidden lg:block">
            <PlaceStamp
              tone={exampleStamp.tone}
              size="large"
              topLabel={exampleStamp.districtNameByLanguage[messages.uiLanguage]}
              name={exampleStamp.placeName}
              statusText={
                exampleStamp.tone === "verified"
                  ? messages.stampVerifiedText
                  : messages.stampMissingText
              }
              rotationDegrees={exampleStamp.rotationDegrees}
              isPressed
              pressOrder={stampIndex * 3}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
