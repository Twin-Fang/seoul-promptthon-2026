import Image from "next/image";
import { Icon } from "@/design/components/Icon";
import { Reveal } from "@/design/components/Reveal";
import { SeoulitLogo } from "@/design/components/SeoulitLogo";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { KeywordMethodDemo } from "./KeywordMethodDemo";
import { LinkMethodDemo } from "./LinkMethodDemo";
import { MethodCard } from "./MethodCard";

interface MethodSectionProps {
  messages: LandingMessages;
  onSuggestionSelected: (query: string) => void;
}

/** "SEOULIT으로 빠르게 장소를 찾아요": 꽃 문양 + 제목 + 방법 카드 2개 */
export function MethodSection({ messages, onSuggestionSelected }: MethodSectionProps) {
  const { beforeLogo, afterLogo } = messages.methodsTitle;
  return (
    <section className="mx-auto flex w-full max-w-showcase flex-col items-center gap-16 px-4 py-24 sm:px-6 2xl:px-24">
      <Reveal className="flex flex-col items-center gap-8">
        <Image
          src="/home/flower-emblem.png"
          alt=""
          width={80}
          height={80}
          unoptimized
          className="animate-spin-slow transition-transform duration-(--seoulit-duration-slow) ease-spring hover:scale-125"
        />
        <h2 className="flex flex-wrap items-center justify-center gap-x-2 text-center text-title tracking-tight sm:text-heading">
          {beforeLogo}
          <SeoulitLogo className="h-7 sm:h-10" />
          {afterLogo}
        </h2>
      </Reveal>
      <div className="grid w-full gap-6 lg:grid-cols-2">
        <Reveal className="min-w-0">
          <MethodCard
            icon={<Icon name="link" className="size-6" />}
            badge={messages.linkMethod.badge}
            description={messages.linkMethod.description}
          >
            <LinkMethodDemo
              copyChip={messages.linkMethod.copyChip}
              searchingLabel={messages.linkMethod.searchingLabel}
              foundPlaces={messages.linkMethod.foundPlaces}
            />
          </MethodCard>
        </Reveal>
        <Reveal order={2} className="min-w-0">
          <MethodCard
            icon={<Icon name="landmark" className="size-6" />}
            badge={messages.keywordMethod.badge}
            description={messages.keywordMethod.description}
          >
            <KeywordMethodDemo
              suggestions={messages.keywordMethod.suggestions}
              onSuggestionSelected={onSuggestionSelected}
            />
          </MethodCard>
        </Reveal>
      </div>
    </section>
  );
}
