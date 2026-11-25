import type { ReactNode } from "react";
import { officialLanguageEditionCodes } from "@/core/languageLabels";
import { Accordion } from "@/design/components/Accordion";
import { Band } from "@/design/components/Band";
import { Card } from "@/design/components/Card";
import { CheckList } from "@/design/components/CheckList";
import { LinkButton } from "@/design/components/LinkButton";
import { NumberedSteps } from "@/design/components/NumberedSteps";
import { SectionHeading } from "@/design/components/SectionHeading";
import { joinClassNames } from "@/design/joinClassNames";
import type { TravelerMessages } from "@/i18n/TravelerMessages";
import { HeroStampCluster } from "./HeroStampCluster";
import { PIPELINE_STEP_IDS } from "./pipelineStepViews";

interface TravelerLandingProps {
  messages: TravelerMessages;
  // 첫 화면 머리에 들어갈 입력 폼
  searchForm: ReactNode;
}

/** 여행자 첫 화면: 머리(제목·입력·도장 예시·사실 3개) > 주홍 띠 > 결과 항목 > 3단계 > 처리 과정 > 앱 공유 > 대시보드 띠 > 질문 */
export function TravelerLanding({ messages, searchForm }: TravelerLandingProps) {
  const { landing } = messages;
  // 제목 옆 사실 3개: 숫자는 제품이 실제로 아는 값 (언어판 수, 단계 수, 지어낸 주소 0)
  const heroFacts = [
    {
      valueText: String(officialLanguageEditionCodes.length),
      label: landing.heroFactLabels.languageEditions,
    },
    {
      valueText: String(PIPELINE_STEP_IDS.length),
      label: landing.heroFactLabels.pipelineSteps,
    },
    { valueText: "0", label: landing.heroFactLabels.inventedAddresses },
  ];

  return (
    <>
      <section className="mx-auto w-full max-w-dashboard px-4 pt-10 sm:px-6 sm:pt-16">
        <div className="grid grid-cols-1 items-center gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_30rem]">
          <div className="min-w-0">
            <p className="label-caps text-accent-text">{landing.heroEyebrow}</p>
            <h1 className="mt-5 animate-rise font-display text-heading font-semibold tracking-tight text-balance text-text sm:text-hero">
              <span className="block">{landing.heroTitleFirstLine}</span>
              <span className="block">
                {landing.heroTitleSecondLine.before}
                {/* 한글 명조에는 기울임꼴이 없어 색으로만 강조 */}
                <em
                  className={joinClassNames(
                    "text-accent-text",
                    messages.uiLanguage === "ko" && "not-italic",
                  )}
                >
                  {landing.heroTitleSecondLine.accent}
                </em>
                {landing.heroTitleSecondLine.after}
              </span>
            </h1>
            <p className="mt-6 max-w-prose text-lg text-text-muted sm:text-lead">
              {landing.heroLead}
            </p>
            <div className="mt-8 max-w-prose">{searchForm}</div>
          </div>
          <HeroStampCluster messages={messages} />
        </div>

        <dl className="mt-12 grid grid-cols-1 border-t border-text sm:mt-16 sm:grid-cols-3">
          {heroFacts.map((heroFact) => (
            <div
              key={heroFact.label}
              className="flex items-baseline gap-3 border-dashed border-border-strong py-4 not-first:border-t sm:px-6 sm:py-5 sm:not-first:border-t-0 sm:not-first:border-l sm:first:pl-0"
            >
              <dd className="font-display text-heading font-semibold text-text tabular-nums">
                {heroFact.valueText}
              </dd>
              <dt className="text-sm text-text-muted">{heroFact.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <Band
        size="line"
        title={landing.heroBandSentence}
        containerClassName="max-w-dashboard"
      />

      <div className="mx-auto flex w-full max-w-dashboard flex-col gap-20 px-4 py-16 sm:px-6 sm:py-24">
        <section className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[20rem_1fr]">
          <SectionHeading size="heading" title={landing.youWillSeeTitle} />
          <ol className="grid grid-cols-1 border-t border-text sm:grid-cols-2 sm:gap-x-10">
            {landing.youWillSeeItems.map((item, itemIndex) => (
              <li
                key={item}
                className="perforation-bottom flex items-baseline gap-4 py-4 text-base text-text"
              >
                <span
                  aria-hidden
                  className="font-mono text-xs font-bold text-accent-text tabular-nums"
                >
                  {String(itemIndex + 1).padStart(2, "0")}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </section>

        <NumberedSteps steps={landing.howItWorksSteps} />

        <section className="flex flex-col gap-8">
          <SectionHeading
            size="heading"
            title={landing.processTitle}
            description={landing.processDescription}
          />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {landing.processCards.map((processCard, cardIndex) => (
              <Card key={processCard.title} entranceOrder={cardIndex}>
                <p className="label-caps font-mono text-accent-text">
                  {String(cardIndex + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-3 font-display text-lead font-semibold text-text">
                  {processCard.title}
                </h3>
                <p className="mt-2 text-base text-text-muted">
                  {processCard.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <Card tone="inverse">
          <div className="grid grid-cols-1 gap-8 sm:p-6 lg:grid-cols-2 lg:gap-12">
            <div>
              <h2 className="font-display text-title tracking-tight sm:text-heading">
                {landing.shareFromAppTitle}
              </h2>
              <p className="mt-4 text-base">{landing.shareFromAppDescription}</p>
            </div>
            <CheckList items={landing.shareFromAppSteps} />
          </div>
        </Card>
      </div>

      <Band
        tone="ink"
        title={landing.dashboardBandTitle}
        description={landing.dashboardBandDescription}
        containerClassName="max-w-dashboard"
        action={
          <LinkButton href="/dashboard" variant="primary" size="large">
            {landing.dashboardBandButton}
          </LinkButton>
        }
      />

      <section
        id="faq"
        className="mx-auto flex w-full max-w-landing flex-col gap-10 px-4 py-16 sm:px-6 sm:py-24"
      >
        <SectionHeading size="display" title={landing.faqTitle} />
        <Accordion
          items={landing.faqItems.map((faqItem) => ({
            itemKey: faqItem.question,
            question: faqItem.question,
            answer: faqItem.answer,
          }))}
        />
      </section>
    </>
  );
}
