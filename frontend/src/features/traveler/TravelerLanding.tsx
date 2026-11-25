import type { ReactNode } from "react";
import { Accordion } from "@/design/components/Accordion";
import { Band } from "@/design/components/Band";
import { Card } from "@/design/components/Card";
import { CheckList } from "@/design/components/CheckList";
import { Icon } from "@/design/components/Icon";
import { LinkButton } from "@/design/components/LinkButton";
import { NumberedSteps } from "@/design/components/NumberedSteps";
import { SectionHeading } from "@/design/components/SectionHeading";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface TravelerLandingProps {
  messages: TravelerMessages;
  // 첫 화면 머리에 들어갈 입력 폼
  searchForm: ReactNode;
}

/** 여행자 첫 화면: 그라데이션 머리(제목·입력·체크 목록) > 3단계 > 처리 과정 > 앱 공유 > 대시보드 띠 > 질문 */
export function TravelerLanding({ messages, searchForm }: TravelerLandingProps) {
  const { landing } = messages;
  return (
    <>
      <section className="seoulit-hero-gradient">
        <div className="mx-auto w-full max-w-landing px-4 pt-10 pb-16 sm:px-6 sm:pt-20">
          <h1 className="animate-rise text-heading tracking-tight text-balance text-text sm:text-hero">
            {landing.heroTitle}
          </h1>
          <p className="mt-3 text-base text-text">{landing.heroPoweredBy}</p>
          <p className="mt-5 max-w-4xl text-lg text-text sm:text-lead">
            <strong className="font-semibold">{landing.heroLeadStrong}</strong>{" "}
            {landing.heroLeadRest}
          </p>
          <div className="mt-8 max-w-4xl">{searchForm}</div>
          <div className="mt-10 border-t border-border pt-10">
            <h2 className="text-lead text-text">{landing.youWillSeeTitle}</h2>
            <div className="mt-5">
              <CheckList items={landing.youWillSeeItems} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-landing flex-col gap-20 px-4 py-20 sm:px-6 sm:py-28">
        <NumberedSteps steps={landing.howItWorksSteps} />

        <section className="flex flex-col gap-8">
          <SectionHeading
            size="heading"
            title={landing.processTitle}
            description={landing.processDescription}
          />
          <div className="flex flex-col gap-5">
            {landing.processCards.map((processCard, cardIndex) => (
              <Card key={processCard.title} tone="mint" entranceOrder={cardIndex}>
                <div className="flex items-start gap-4 sm:px-14">
                  <Icon name="checkCircle" className="mt-1 size-7" />
                  <div>
                    <h3 className="text-title text-text">{processCard.title}</h3>
                    <p className="mt-2 text-base text-text">
                      {processCard.description}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Card tone="lavender">
          <div className="flex flex-col gap-6 sm:p-8">
            <SectionHeading
              size="heading"
              title={landing.shareFromAppTitle}
              description={
                <span className="text-text">
                  {landing.shareFromAppDescription}
                </span>
              }
            />
            <CheckList items={landing.shareFromAppSteps} />
          </div>
        </Card>
      </div>

      <Band
        title={landing.dashboardBandTitle}
        description={landing.dashboardBandDescription}
        action={
          <LinkButton href="/dashboard" variant="dark" size="large">
            {landing.dashboardBandButton}
          </LinkButton>
        }
      />

      <section
        id="faq"
        className="mx-auto flex w-full max-w-landing flex-col gap-10 px-4 py-20 sm:px-6 sm:py-28"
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
