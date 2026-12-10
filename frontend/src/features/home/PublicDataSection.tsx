import { Icon } from "@/design/components/Icon";
import { Reveal } from "@/design/components/Reveal";
import type { LandingMessages } from "@/i18n/LandingMessages";
import { publicDataSources } from "./publicDataSources";

// 넓은 화면의 열 수 (같은 줄 카드가 차례로 떠오름)
const COLUMN_COUNT = 4;

/** 공공데이터 12종 카드: 흰 원 아이콘 > 이름 > 설명 */
export function PublicDataSection({ messages }: { messages: LandingMessages }) {
  return (
    <section className="mx-auto flex w-full max-w-gallery flex-col gap-12 px-4 py-24 sm:px-6 2xl:px-16">
      <Reveal className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-title tracking-tight sm:text-heading">
          {messages.publicDataTitle}
        </h2>
        <p className="text-lg text-text-muted">{messages.publicDataLead}</p>
      </Reveal>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {publicDataSources.map(({ sourceId, iconName }, sourceIndex) => {
          const item = messages.publicDataItems[sourceId];
          return (
            <li key={sourceId}>
              <Reveal order={sourceIndex % COLUMN_COUNT} className="h-full">
                <div className="group flex h-full flex-col items-start gap-2 rounded-card bg-surface-muted p-8 2xl:p-10 transition-transform duration-(--seoulit-duration-base) ease-spring hover:-translate-y-1">
                  <span className="mb-3 flex size-14 items-center justify-center rounded-full bg-surface text-tag-teal transition-transform duration-(--seoulit-duration-base) ease-spring group-hover:scale-110 group-hover:-rotate-6">
                    <Icon name={iconName} className="size-7" />
                  </span>
                  <h3 className="text-lead tracking-tight 2xl:text-title">{item.name}</h3>
                  <p className="text-base text-text-muted 2xl:text-lead">{item.description}</p>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
