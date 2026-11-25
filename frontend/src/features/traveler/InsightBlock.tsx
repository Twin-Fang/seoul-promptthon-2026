import type { AnalysisInsight } from "@/api/seoulitApiTypes";
import { Badge } from "@/design/components/Badge";
import type { TravelerMessages } from "@/i18n/TravelerMessages";

interface InsightBlockProps {
  insight: AnalysisInsight;
  messages: TravelerMessages;
}

/** 영상 요약: 한 줄 요약, 주제 칩, 해시태그, 음식, 팁 (영상 글에 적힌 것만, 빈 항목은 생략) */
export function InsightBlock({ insight, messages }: InsightBlockProps) {
  const themes = insight.themes ?? [];
  const hashtags = insight.hashtags ?? [];
  const foods = insight.foods ?? [];
  const tips = insight.tips ?? [];
  const hasNothingToShow =
    !insight.summary &&
    themes.length + hashtags.length + foods.length + tips.length === 0;
  if (hasNothingToShow) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      {insight.summary && (
        <p className="text-lead text-text">{insight.summary}</p>
      )}
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
        {themes.length > 0 && (
          <div className="contents">
            <dt className="font-semibold text-link">
              {messages.insightThemesLabel}
            </dt>
            <dd className="flex flex-wrap gap-1.5">
              {themes.map((theme) => (
                <Badge key={theme} tone="lavender">
                  {theme}
                </Badge>
              ))}
            </dd>
          </div>
        )}
        {foods.length > 0 && (
          <div className="contents">
            <dt className="font-semibold text-link">
              {messages.insightFoodsLabel}
            </dt>
            <dd className="flex flex-wrap gap-1.5">
              {foods.map((food) => (
                <Badge key={`${food.name}-${food.placeName ?? ""}`}>
                  {food.placeName
                    ? messages.formatFoodAtPlace(food.name, food.placeName)
                    : food.name}
                </Badge>
              ))}
            </dd>
          </div>
        )}
        {tips.length > 0 && (
          <div className="contents">
            <dt className="font-semibold text-link">
              {messages.insightTipsLabel}
            </dt>
            <dd>
              <ul className="flex flex-col gap-1 text-text">
                {tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {hashtags.length > 0 && (
          <div className="contents">
            <dt className="font-semibold text-link">
              {messages.insightHashtagsLabel}
            </dt>
            <dd className="break-words text-text-muted">{hashtags.join(" ")}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
